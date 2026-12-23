// engine/simulation/monteCarloTally.ts
//
// Counting how each simulated run ended.
import type { Tournament } from "@/modules/tournament/types"

export interface TeamSimStats {
  teamId: string
  wins: number
  runnerUp: number
  top4: number
  groupAdvanced: number
  totalPoints: number
  totalGF: number
  totalGA: number
  topThree: number
  /**
   * Runs the team reached each knockout round, by distance from the final:
   * [final, semifinal, quarterfinal, …]. Empty for a double-elimination
   * bracket, whose rounds are not a ladder of stages.
   */
  reach: number[]
  /** Runs the team finished in each place of its own table (league tier or group), 0 = first. */
  positions: number[]
}

/** One pairing that contested the final, and how many runs it did. */
export interface SimFinal {
  teamIds: [string, string]
  count: number
}

/** What the runs add up into. */
export interface Tally {
  stats: Map<string, TeamSimStats>
  finals: Map<string, number>
}

function bump(arr: number[], i: number) {
  arr[i] = (arr[i] ?? 0) + 1
}

interface KnockoutOutcome {
  winnerId: string | null
  runnerUpId: string | null
  top4Ids: string[]
}

/** Champion, runner-up, last four, the final's pairing and how far everyone got. */
export function recordKnockout(t: Tournament, outcome: KnockoutOutcome, tally: Tally) {
  const { stats, finals } = tally
  if (outcome.winnerId) {
    const s = stats.get(outcome.winnerId)
    if (s) s.wins++
  }
  if (outcome.runnerUpId) {
    const s = stats.get(outcome.runnerUpId)
    if (s) s.runnerUp++
  }
  for (const id of outcome.top4Ids) {
    const s = stats.get(id)
    if (s) s.top4++
  }
  if (outcome.winnerId && outcome.runnerUpId) {
    const key = [outcome.winnerId, outcome.runnerUpId].sort().join("|")
    finals.set(key, (finals.get(key) ?? 0) + 1)
  }
  if (t.doubleElim) return
  const last = t.rounds.length - 1
  t.rounds.forEach((round, r) => {
    for (const m of round.matches) {
      for (const id of [m.homeId, m.awayId]) {
        const s = id ? stats.get(id) : undefined
        if (s) bump(s.reach, last - r)
      }
    }
  })
}

export function recordPositions(standings: { teamId: string }[], stats: Map<string, TeamSimStats>) {
  standings.forEach((row, rank) => {
    const s = stats.get(row.teamId)
    if (s) bump(s.positions, rank)
  })
}
