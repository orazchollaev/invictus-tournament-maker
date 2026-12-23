// engine/simulation/monteCarlo.ts
import type { TeamSimStats, SimFinal, Tally } from "./monteCarloTally"
import type { Tournament } from "@/modules/tournament/types"
import type { Team } from "@/modules/teams/types"
import { buildTemplate, runOnce, cloneForRun, resetForRun, getBracketRounds } from "./monteCarloRun"
import { tournamentAdjustments } from "./form"

export interface MonteCarloResult {
  runs: number
  format: string
  teamStats: TeamSimStats[]
  hasGroups: boolean
  bracketRounds: number
  /** Played results were kept and only the rest was simulated. */
  fromCurrent: boolean
  /** The most common finals, most frequent first. */
  finals: SimFinal[]
}

export interface MonteCarloOptions {
  /** Keep every result already played and simulate only what is left. */
  fromCurrent?: boolean
}

const TOP_FINALS = 10

export async function runMonteCarloSimulations(
  tournament: Tournament,
  teams: Team[],
  n: number,
  onProgress: (completed: number) => void,
  cancelSignal: { cancelled: boolean },
  options: MonteCarloOptions = {}
): Promise<MonteCarloResult | null> {
  const fromCurrent = !!options.fromCurrent
  // From scratch: one emptied template, wiped again before every run. From the
  // current state: the tournament as it stands, copied afresh for every run.
  const template = fromCurrent
    ? (JSON.parse(JSON.stringify(tournament)) as Tournament)
    : buildTemplate(tournament)
  // Measured from the real tournament, before buildTemplate wipes its results.
  const adjustments = tournamentAdjustments(tournament)

  const statsMap = new Map<string, TeamSimStats>()
  for (const teamId of tournament.teamIds) {
    statsMap.set(teamId, {
      teamId,
      wins: 0,
      runnerUp: 0,
      top4: 0,
      groupAdvanced: 0,
      totalPoints: 0,
      totalGF: 0,
      totalGA: 0,
      topThree: 0,
      reach: [],
      positions: [],
    })
  }
  const tally: Tally = { stats: statsMap, finals: new Map() }

  const BATCH = 250
  let completed = 0

  while (completed < n) {
    if (cancelSignal.cancelled) return null

    const end = Math.min(completed + BATCH, n)
    for (let i = completed; i < end; i++) {
      if (fromCurrent) {
        runOnce(cloneForRun(template), teams, tally, adjustments, true)
      } else {
        resetForRun(template)
        runOnce(template, teams, tally, adjustments, false)
      }
    }
    completed = end
    onProgress(completed)

    await new Promise<void>((resolve) => setTimeout(resolve, 0))
  }

  const teamStats = Array.from(statsMap.values())
  // Fill the holes where a team never reached a round or never finished in a place.
  const reachLen = Math.max(0, ...teamStats.map((s) => s.reach.length))
  const posLen = Math.max(0, ...teamStats.map((s) => s.positions.length))
  for (const s of teamStats) {
    s.reach = Array.from({ length: reachLen }, (_, i) => s.reach[i] ?? 0)
    s.positions = Array.from({ length: posLen }, (_, i) => s.positions[i] ?? 0)
  }
  const finals = [...tally.finals]
    .map(([key, count]) => ({ teamIds: key.split("|") as [string, string], count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, TOP_FINALS)

  return {
    runs: n,
    format: tournament.format,
    teamStats,
    hasGroups: tournament.format === "group+bracket",
    bracketRounds: getBracketRounds(tournament),
    fromCurrent,
    finals,
  }
}
