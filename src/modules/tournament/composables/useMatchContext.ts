import { computed } from "vue"
import {
  allMatches,
  buildLineup,
  computeFatigueByPlayer,
  decideKnockoutResult,
  generateMatchStats,
  isFatigueFactorEnabled,
  isInjuryFatigueImpactEnabled,
  matchHomeAdvantage,
  playedMatches,
  resolvePower,
  simulateMatch,
  teamFormation,
  unavailablePlayersByMatch,
  type AggregateOffset,
  type KnockoutDecision,
  type WatchedMatch,
} from "@/engine"
import { usePlayersStore } from "@/modules/players/store"
import type { Team } from "@/modules/teams/types"
import type { MatchStats } from "@/modules/tournament/types"
import { useTournamentStore } from "@/modules/tournament/store"

/** The fixture a score window is open on, as its props describe it. */
export interface MatchFixture {
  homeTeam: Team | null | undefined
  awayTeam: Team | null | undefined
  matchId?: string
  leg?: 1 | 2
  requiresWinner?: boolean
  aggregateOffset?: AggregateOffset | null
}

/** The part of a decided tie that a save, a stash and the live window all carry. */
export function watchedFrom({ result }: KnockoutDecision): WatchedMatch {
  return {
    home: result.home,
    away: result.away,
    ...(result.penHome !== undefined && result.penAway !== undefined
      ? { penHome: result.penHome, penAway: result.penAway }
      : {}),
    ...(result.ft ? { ft: result.ft } : {}),
    ...(result.reds ? { reds: result.reds } : {}),
  }
}

/**
 * Everything the tournament knows about one fixture before it is played (who
 * is hurt, how tired the squads are, whose ground it is) and the two ways to
 * play it out from there: roll a result, and write the report for a result.
 */
export function useMatchContext(fixture: MatchFixture) {
  const playersStore = usePlayersStore()
  const tournamentStore = useTournamentStore()

  /**
   * The tournament this fixture belongs to, found by searching for the match
   * id rather than threaded down as a prop — the score window is opened from
   * four different card components, each several layers under whichever page
   * already resolved the tournament, and match ids are effectively unique
   * (see engine/core/utils.ts:uid), so a search is far cheaper than plumbing
   * an id through every one of those layers for this alone.
   */
  const tournament = computed(() => {
    if (!fixture.matchId) return undefined
    return tournamentStore.tournaments.find((t) =>
      allMatches(t).some((entry) => entry.match.id === fixture.matchId)
    )
  })

  /**
   * Players this fixture's two sides cannot field — hurt in an earlier match
   * and not yet due back (see engine/simulation/injuries.ts). Rolling or
   * watching a match goes through the same filter the post-save sweep in
   * ensure.ts applies, so an injured player is exactly as unavailable whether
   * the score was typed in, tapped to simulate, or watched live.
   */
  const unavailable = computed(() => {
    const entry =
      tournament.value && fixture.matchId
        ? unavailablePlayersByMatch(tournament.value).get(`${fixture.matchId}:${fixture.leg ?? 1}`)
        : undefined
    return {
      home: new Set(entry?.unavailableHomeIds),
      away: new Set(entry?.unavailableAwayIds),
    }
  })

  /** This fixture's home edge — the tournament's own, or 0 for a neutral final. */
  const homeAdvantage = computed(() =>
    tournament.value && fixture.matchId
      ? matchHomeAdvantage(tournament.value, fixture.matchId)
      : undefined
  )

  /**
   * How tired each side's players are coming into this fixture (see
   * engine/simulation/fatigue.ts) — read once per match from the tournament's
   * own history. Empty when neither the fatigue nor the injury-fatigue
   * setting is on, so every reader can pass it straight through.
   */
  const fatigueByTeam = computed<{ home?: Map<string, number>; away?: Map<string, number> }>(() => {
    const t = tournament.value
    if (!t || !fixture.homeTeam || !fixture.awayTeam) return {}
    if (!isFatigueFactorEnabled() && !isInjuryFatigueImpactEnabled()) return {}
    const history = playedMatches(t).map((e) => ({
      homeId: e.homeId,
      awayId: e.awayId,
      result: e.result,
    }))
    return {
      home: computeFatigueByPlayer(fixture.homeTeam.id, history),
      away: computeFatigueByPlayer(fixture.awayTeam.id, history),
    }
  })

  /** Both squads without the players who are out hurt. */
  const squads = computed(() => ({
    home: playersStore
      .byTeam(fixture.homeTeam?.id ?? "")
      .filter((p) => !unavailable.value.home.has(p.id)),
    away: playersStore
      .byTeam(fixture.awayTeam?.id ?? "")
      .filter((p) => !unavailable.value.away.has(p.id)),
  }))

  /**
   * Roll the tie without writing anything.
   *
   * A knockout tie goes through the whole rule — ninety minutes, extra time,
   * then kicks — which is more than the four numbers the score window can
   * emit on Save. The score at ninety rides along in the stash instead, where
   * the sweep after the commit picks it up; see engine/events/pending.ts.
   */
  function rollTie(): KnockoutDecision {
    const fakeMatch = {
      id: fixture.matchId ?? "",
      homeId: fixture.homeTeam!.id,
      awayId: fixture.awayTeam!.id,
    }
    const bothTeams = [fixture.homeTeam!, fixture.awayTeam!]
    if (!fixture.requiresWinner) {
      return {
        result: simulateMatch(fakeMatch as never, bothTeams, undefined, homeAdvantage.value),
      }
    }
    return decideKnockoutResult(fakeMatch as never, bothTeams, {
      aggregateOffset: fixture.aggregateOffset,
      homeAdvantage: homeAdvantage.value,
    })
  }

  /** A minute-by-minute report that adds up to the given result. */
  function statsFor(decision: KnockoutDecision): MatchStats {
    const { result } = decision
    const { home: homeSquad, away: awaySquad } = squads.value
    const { home: homeFatigue, away: awayFatigue } = fatigueByTeam.value
    const lineup = (squad: typeof homeSquad, team: Team, fatigue?: Map<string, number>) =>
      buildLineup(squad, Math.random, teamFormation(team), [], false, fatigue)
    return generateMatchStats({
      homeLineup: lineup(homeSquad, fixture.homeTeam!, homeFatigue),
      awayLineup: lineup(awaySquad, fixture.awayTeam!, awayFatigue),
      homePower: resolvePower(fixture.homeTeam!),
      awayPower: resolvePower(fixture.awayTeam!),
      homeGoals: result.home,
      awayGoals: result.away,
      ...(decision.extraTimeGoals ? { extraTime: decision.extraTimeGoals } : {}),
      ...(result.penHome !== undefined && result.penAway !== undefined
        ? { penHome: result.penHome, penAway: result.penAway }
        : {}),
      ...(decision.shootout ? { shootoutOutcome: decision.shootout } : {}),
      ...(result.reds ? { reds: result.reds } : {}),
      homeSquad,
      awaySquad,
      ...(homeFatigue ? { homeFatigue } : {}),
      ...(awayFatigue ? { awayFatigue } : {}),
    })
  }

  return { tournament, homeAdvantage, fatigueByTeam, squads, rollTie, statsFor }
}

export type MatchContext = ReturnType<typeof useMatchContext>
