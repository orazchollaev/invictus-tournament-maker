// engine/simulation/monteCarloRun.ts
//
// One simulated run of a whole tournament, on a copy that is reset and reused between runs.
import type { Team } from "@/modules/teams/types"
import { simulateMatch } from "./simulation"
import { decideKnockoutResult, leg2Offset } from "./knockout"
import type { Tournament } from "@/modules/tournament/types"
import {
  reconcileDoubleElim,
  doubleElimPlacements,
  doubleElimWinnerId,
} from "@/engine/formats/doubleElim"
import { propagateRedraw } from "@/engine/formats/redraw"
import { propagateWinners, getWinnerId } from "@/engine/formats/bracket"
import { knockoutHomeAdvantage } from "@/engine/core/venue"
import { isLeagueLike } from "@/engine/formats/kinds"
import {
  getLeaguePlayoffData,
  getLeaguePlayoffQualifierIds,
  seedLeaguePlayoffBracket,
} from "@/engine/formats/leaguePlayoff"
import { type Tally, recordKnockout, recordPositions } from "./monteCarloTally"
import { simulateAllGroups } from "@/engine/formats/groups"
import { seedBracketFromGroups } from "@/engine/formats/tournament"
import { recalcLeagueStandings } from "@/engine/formats/league"

/**
 * Form adjustments for a Monte Carlo run. Every run replays the tournament from
 * an empty template, so there is no in-run history worth recomputing per match;
 * instead the projection starts from the form the teams actually carry right
 * now, measured once from the real tournament and held fixed across all runs.
 */
type Adjustments = Map<string, number> | undefined

/**
 * A copy for one run that shares every played result with the base instead of
 * copying it. Results are replaced, never edited, so sharing is safe, and it
 * keeps a run from the current state cheap even with every report attached.
 */
export function cloneForRun<T>(value: T): T {
  if (Array.isArray(value)) return value.map(cloneForRun) as T
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) {
      out[k] = k === "result" || k === "leg2Result" || k === "stats" ? v : cloneForRun(v)
    }
    return out as T
  }
  return value
}

function simDoubleLegInPlace(
  match: any,
  teams: Team[],
  adjustments: Adjustments,
  homeAdvantage: number | undefined
) {
  if (!match.homeId || !match.awayId) return
  if (!match.result) {
    match.result = simulateMatch(match, teams, adjustments, homeAdvantage)
  }
  if (match.leg2Result === null) {
    // Leg 2 reverses the fixture, so leg 1 goes over flipped into its frame.
    const leg2 = { id: match.id, homeId: match.awayId, awayId: match.homeId }
    match.leg2Result = decideKnockoutResult(leg2 as any, teams, {
      adjustments,
      aggregateOffset: leg2Offset(match),
      homeAdvantage,
    }).result
  }
}

function simBracketInPlace(
  t: Tournament,
  teams: Team[],
  adjustments: Adjustments
): { winnerId: string | null; runnerUpId: string | null; top4Ids: string[] } {
  const rounds = t.rounds
  // Drawing each round, every run draws its own pairings.
  const propagate = () => {
    if (t.doubleElim) reconcileDoubleElim(rounds)
    else if (t.redrawRounds) propagateRedraw(rounds)
    else propagateWinners(rounds, teams)
  }
  for (let r = 0; r < rounds.length; r++) {
    propagate()
    rounds[r].matches.forEach((match) => {
      if (!match.homeId || !match.awayId) return
      const homeAdvantage = knockoutHomeAdvantage(t, r, match)
      if (match.leg2Result !== undefined) {
        simDoubleLegInPlace(match, teams, adjustments, homeAdvantage)
      } else if (!match.result) {
        match.result = decideKnockoutResult(match, teams, { adjustments, homeAdvantage }).result
      }
    })
  }
  propagate()

  if (t.doubleElim) {
    const placed = doubleElimPlacements(rounds)
    return {
      winnerId: doubleElimWinnerId(rounds),
      runnerUpId: placed[1] ?? null,
      top4Ids: placed.slice(0, 4),
    }
  }

  const final = rounds[rounds.length - 1]?.matches[0]
  const winnerId = final ? getWinnerId(final) : null
  const runnerUpId = winnerId ? (final.homeId === winnerId ? final.awayId : final.homeId) : null

  const top4Ids: string[] = []
  if (rounds.length >= 2) {
    for (const m of rounds[rounds.length - 2].matches) {
      if (m.homeId) top4Ids.push(m.homeId)
      if (m.awayId) top4Ids.push(m.awayId)
    }
  }

  return { winnerId, runnerUpId, top4Ids }
}

export function resetForRun(t: Tournament) {
  if (t.format === "bracket") {
    for (let r = 0; r < t.rounds.length; r++) {
      for (const m of t.rounds[r].matches) {
        if (r > 0) {
          m.homeId = null
          m.awayId = null
          m.result = null
          if (m.leg2Result !== undefined) m.leg2Result = null
          // A drawn round is drawn again in every run.
          delete t.rounds[r].drawn
        } else {
          const isBye = (m.homeId && !m.awayId) || (!m.homeId && m.awayId)
          if (!isBye) {
            m.result = null
            if (m.leg2Result !== undefined) m.leg2Result = null
          }
        }
      }
    }
  } else if (t.format === "group+bracket") {
    t.groupsDone = false
    t.rounds = []
    for (const g of t.groups ?? []) {
      for (const m of g.matches) m.result = null
      g.standings.forEach((s) => {
        s.played = s.won = s.drawn = s.lost = s.gf = s.ga = s.gd = s.pts = 0
      })
    }
  } else if (isLeagueLike(t)) {
    if (t.league) {
      for (const md of t.league.matchdays) {
        for (const m of md.matches) m.result = null
      }
      t.league.standings.forEach((s) => {
        s.played = s.won = s.drawn = s.lost = s.gf = s.ga = s.gd = s.pts = 0
      })
    }
    if (t.tiers) {
      for (const tier of t.tiers) {
        for (const md of tier.league.matchdays) {
          for (const m of md.matches) m.result = null
        }
        tier.league.standings.forEach((s) => {
          s.played = s.won = s.drawn = s.lost = s.gf = s.ga = s.gd = s.pts = 0
        })
      }
    }
    resetLeaguePlayoff(t)
  }
  t.winnerId = null
}

/** The playoff bracket is re-seeded from scratch every run, so clear it. */
function resetLeaguePlayoff(t: Tournament) {
  const data = getLeaguePlayoffData(t)
  if (!data?.enabled) return
  data.started = false
  t.rounds = []
}

/**
 * Plays the knockout stage that a league-like phase feeds into and records the
 * outcome. Swiss always ends this way, and a league with the playoff enabled
 * does too — in both cases the champion is the bracket winner, not the team
 * that topped the table.
 */
function runLeaguePlayoff(
  t: Tournament,
  teams: Team[],
  tally: Tally,
  adjustments: Adjustments,
  fromCurrent: boolean
): boolean {
  const data = getLeaguePlayoffData(t)
  if (!data?.enabled) return false

  // From the current state, a play-off already drawn is played on as it stands.
  const keep = fromCurrent && data.started
  if (!keep) resetLeaguePlayoff(t)
  for (const id of getLeaguePlayoffQualifierIds(t)) {
    const s = tally.stats.get(id)
    if (s) s.groupAdvanced++
  }

  if (!keep) seedLeaguePlayoffBracket(t, teams, data.seedMode)
  recordKnockout(t, simBracketInPlace(t, teams, adjustments), tally)
  return true
}

export function runOnce(
  t: Tournament,
  teams: Team[],
  tally: Tally,
  adjustments: Adjustments,
  fromCurrent: boolean
) {
  const { stats } = tally
  if (t.format === "bracket") {
    recordKnockout(t, simBracketInPlace(t, teams, adjustments), tally)
  } else if (t.format === "group+bracket") {
    // From the current state, a bracket already seeded from the groups stays as drawn.
    if (!(fromCurrent && t.groupsDone)) {
      simulateAllGroups(t, teams)
      seedBracketFromGroups(t, teams, t.playoffSeedMode ?? "cross")
    }
    for (const g of t.groups ?? []) recordPositions(g.standings, stats)

    for (const m of t.rounds[0]?.matches ?? []) {
      if (m.homeId) {
        const s = stats.get(m.homeId)
        if (s) s.groupAdvanced++
      }
      if (m.awayId) {
        const s = stats.get(m.awayId)
        if (s) s.groupAdvanced++
      }
    }

    recordKnockout(t, simBracketInPlace(t, teams, adjustments), tally)
  } else if (isLeagueLike(t)) {
    // With a playoff, the table only decides who qualifies; the bracket below
    // decides the champion, so rank 1 must not also be credited with a win.
    const hasPlayoff = !!getLeaguePlayoffData(t)?.enabled
    if (t.tiers?.length) {
      for (const tier of t.tiers) {
        for (const md of tier.league.matchdays) {
          for (const m of md.matches) {
            if (!m.result) m.result = simulateMatch(m as any, teams, adjustments, t.homeAdvantage)
          }
        }
        recalcLeagueStandings(
          tier.league,
          t.tiebreaker,
          t.winPoints ?? 3,
          t.drawPoints ?? 1,
          t.lossPoints ?? 0,
          t.teamPointAdjustments
        )
        recordPositions(tier.league.standings, stats)
      }
      const topTier = t.tiers[0].league.standings
      topTier.forEach((s, rank) => {
        const st = stats.get(s.teamId)
        if (!st) return
        if (rank === 0 && !hasPlayoff) st.wins++
        if (rank < 3) st.topThree++
        st.totalPoints += s.pts
        st.totalGF += s.gf
        st.totalGA += s.ga
      })
    } else if (t.league) {
      for (const md of t.league.matchdays) {
        for (const m of md.matches) {
          if (!m.result) m.result = simulateMatch(m as any, teams, adjustments, t.homeAdvantage)
        }
      }
      recalcLeagueStandings(
        t.league,
        t.tiebreaker,
        t.winPoints ?? 3,
        t.drawPoints ?? 1,
        t.lossPoints ?? 0,
        t.teamPointAdjustments
      )
      recordPositions(t.league.standings, stats)
      t.league.standings.forEach((s, rank) => {
        const st = stats.get(s.teamId)
        if (!st) return
        if (rank === 0 && !hasPlayoff) st.wins++
        if (rank < 3) st.topThree++
        st.totalPoints += s.pts
        st.totalGF += s.gf
        st.totalGA += s.ga
      })
    }
    runLeaguePlayoff(t, teams, tally, adjustments, fromCurrent)
  }
}

export function buildTemplate(tournament: Tournament): Tournament {
  const clone = JSON.parse(JSON.stringify(tournament)) as Tournament
  if (clone.format === "bracket") {
    for (let r = 0; r < clone.rounds.length; r++) {
      for (const m of clone.rounds[r].matches) {
        if (r > 0) {
          m.homeId = null
          m.awayId = null
          m.result = null
          if (m.leg2Result !== undefined) m.leg2Result = null
          delete clone.rounds[r].drawn
        } else {
          const isBye = (m.homeId && !m.awayId) || (!m.homeId && m.awayId)
          if (!isBye) {
            m.result = null
            if (m.leg2Result !== undefined) m.leg2Result = null
          }
        }
      }
    }
  } else if (clone.format === "group+bracket") {
    clone.groupsDone = false
    clone.rounds = []
    for (const g of clone.groups ?? []) {
      for (const m of g.matches) m.result = null
      g.standings.forEach((s) => {
        s.played = s.won = s.drawn = s.lost = s.gf = s.ga = s.gd = s.pts = 0
      })
    }
  } else if (isLeagueLike(clone)) {
    resetLeaguePlayoff(clone)
    if (clone.league) {
      for (const md of clone.league.matchdays) {
        for (const m of md.matches) m.result = null
      }
      clone.league.standings.forEach((s) => {
        s.played = s.won = s.drawn = s.lost = s.gf = s.ga = s.gd = s.pts = 0
      })
    }
    if (clone.tiers) {
      for (const tier of clone.tiers) {
        for (const md of tier.league.matchdays) {
          for (const m of md.matches) m.result = null
        }
        tier.league.standings.forEach((s) => {
          s.played = s.won = s.drawn = s.lost = s.gf = s.ga = s.gd = s.pts = 0
        })
      }
    }
  }
  clone.winnerId = null
  return clone
}

export function getBracketRounds(tournament: Tournament): number {
  if (tournament.format === "bracket") return tournament.rounds.length
  if (isLeagueLike(tournament)) {
    const data = getLeaguePlayoffData(tournament)
    if (!data?.enabled) return 0
    return Math.ceil(Math.log2(Math.max(data.qualifierCount, 2)))
  }
  if (tournament.format === "group+bracket") {
    const qpg = tournament.qualifiersPerGroup ?? 2
    const gc = tournament.groups?.length ?? 2
    const wc = tournament.wildcardCount ?? 0
    const total = qpg * gc + wc
    return Math.ceil(Math.log2(Math.max(total, 2))) + 1
  }
  return 0
}
