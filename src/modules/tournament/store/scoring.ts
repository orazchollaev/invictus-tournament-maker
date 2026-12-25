import type { Ref } from "vue"
import type { Tournament, Tiebreaker } from "@/domain/types/tournament"
import {
  recalcStandings,
  recalcLeagueStandings,
  allLeagueDone,
  getLeagueWinner,
  allTiersDone,
  isLeagueLike,
  getTiersWinner,
  getLeaguePlayoffData,
  clampHomeAdvantage,
  syncPromotionPlayoffs,
  setAwayGoalsRule,
  propagateHost,
  knockoutWinnerId,
} from "@/domain"
import type { Team } from "@/domain/types/team"
import { adjustedTeams, makeWithTournament } from "./helpers"

/**
 * Recompute every standings table in a tournament, then refresh the
 * champion.
 *
 * This cascade was copy-pasted into three actions, and only one of them
 * (setPointsConfig) also refreshed `winnerId`. So changing the tiebreaker
 * or a points adjustment could reorder a finished table and leave the old
 * champion recorded. One function, one behaviour.
 */
/**
 * The away-goals rule, on the tournament and on every two-legged tie still to
 * be decided — including a league or Swiss play-off's, built later from the
 * flag. Ties already settled keep the rule they were settled under.
 */
export function applyAwayGoals(t: Tournament, on: boolean) {
  if (on) t.awayGoals = true
  else delete t.awayGoals
  setAwayGoalsRule([...t.rounds.flatMap((r) => r.matches), t.thirdPlaceMatch], on)
}

/**
 * Drawing each round, on or off. A round already paired — drawn or played —
 * keeps its pairing; only rounds still waiting follow the new rule. Never on a
 * double bracket, whose losers side is wired to the winners path.
 */
export function applyRedrawRounds(t: Tournament, on: boolean, teams: Team[]) {
  if (on && !t.doubleElim) t.redrawRounds = true
  else delete t.redrawRounds
  if (!t.rounds.length || t.doubleElim) return
  propagateHost(t, teams)
  t.winnerId = knockoutWinnerId(t)
}

export function recalcAllStandings(t: Tournament) {
  const winPts = t.winPoints ?? 3
  const drawPts = t.drawPoints ?? 1
  const lossPts = t.lossPoints ?? 0
  const adj = t.teamPointAdjustments

  if (isLeagueLike(t)) {
    if (t.tiers?.length) {
      t.tiers.forEach((tier) =>
        recalcLeagueStandings(tier.league, t.tiebreaker, winPts, drawPts, lossPts, adj)
      )
      if (allTiersDone(t) && !getLeaguePlayoffData(t)?.enabled) {
        t.winnerId = getTiersWinner(t)
      }
    } else if (t.league) {
      recalcLeagueStandings(t.league, t.tiebreaker, winPts, drawPts, lossPts, adj)
      if (allLeagueDone(t) && !getLeaguePlayoffData(t)?.enabled) {
        t.winnerId = getLeagueWinner(t)
      }
    }
  } else if (t.groups) {
    t.groups.forEach((g) => recalcStandings(g, t.tiebreaker, winPts, drawPts, lossPts, adj))
  }
}

export function useScoringActions(tournaments: Ref<Tournament[]>, getTeams: () => Team[]) {
  const withTournament = makeWithTournament(tournaments)

  /** A re-ranked division table can change who plays its promotion play-off. */
  function recalcAndSync(t: Tournament) {
    recalcAllStandings(t)
    syncPromotionPlayoffs(t, adjustedTeams(getTeams(), t))
  }

  function setTiebreaker(tournamentId: string, tiebreaker: Tiebreaker) {
    withTournament(tournamentId, (t) => {
      t.tiebreaker = [...tiebreaker]
      recalcAndSync(t)
    })
  }

  function setAwayGoals(tournamentId: string, on: boolean) {
    withTournament(tournamentId, (t) => applyAwayGoals(t, on))
  }

  function setRedrawRounds(tournamentId: string, on: boolean) {
    withTournament(tournamentId, (t) => applyRedrawRounds(t, on, adjustedTeams(getTeams(), t)))
  }

  function setPointsConfig(
    tournamentId: string,
    winPoints: number,
    drawPoints: number,
    lossPoints: number
  ) {
    withTournament(tournamentId, (t) => {
      t.winPoints = winPoints
      t.drawPoints = drawPoints
      t.lossPoints = lossPoints
      recalcAndSync(t)
    })
  }

  /**
   * Where the matches are played. Only simulation reads it, so nothing is
   * recalculated: results already on the board stay as they were played.
   * A null home edge drops the field, putting the tournament back on the
   * app-wide setting.
   */
  function setVenue(tournamentId: string, homeAdvantage: number | null, neutralFinal: boolean) {
    withTournament(tournamentId, (t) => {
      if (homeAdvantage === null) delete t.homeAdvantage
      else t.homeAdvantage = clampHomeAdvantage(homeAdvantage)
      if (neutralFinal) t.neutralFinal = true
      else delete t.neutralFinal
    })
  }

  /** Whether a transfer window runs before each new season. */
  function setAutoTransfers(tournamentId: string, enabled: boolean) {
    withTournament(tournamentId, (t) => {
      if (enabled) t.autoTransfers = true
      else delete t.autoTransfers
    })
  }

  function setTeamPointAdjustment(tournamentId: string, teamId: string, value: number) {
    withTournament(tournamentId, (t) => {
      if (!t.teamPointAdjustments) t.teamPointAdjustments = {}
      if (value === 0) {
        delete t.teamPointAdjustments[teamId]
      } else {
        t.teamPointAdjustments[teamId] = value
      }
      recalcAndSync(t)
    })
  }

  /** Power deltas feed simulation, not standings — nothing to recalc. */
  function setTeamPowerAdjustment(tournamentId: string, teamId: string, value: number) {
    withTournament(tournamentId, (t) => {
      if (!t.teamPowerAdjustments) t.teamPowerAdjustments = {}
      if (value === 0) {
        delete t.teamPowerAdjustments[teamId]
      } else {
        t.teamPowerAdjustments[teamId] = value
      }
    })
  }

  return {
    setTiebreaker,
    setAwayGoals,
    setRedrawRounds,
    setPointsConfig,
    setVenue,
    setAutoTransfers,
    setTeamPointAdjustment,
    setTeamPowerAdjustment,
  }
}
