// engine/events/ensure.ts
//
// Results are committed in a dozen places across the bracket, group,
// league and third-place slices. Rather than thread event generation
// through every one of them, this sweeps the tournament afterwards and
// fills in whatever is missing — the same shape as `recalcAllStandings`,
// which solved the same spread-out-mutation problem for tables.
//
// The sweep is idempotent: a result that already carries stats (or is
// explicitly marked `null`) is skipped, so repeated calls cost one pass
// over the match list and nothing more.
import type { Player } from "@/modules/players/types"
import type { Team } from "@/modules/teams/types"
import type { Tournament, RedCard } from "@/modules/tournament/types"
import { forEachMatch, playedMatches, isBye, type MatchEntry } from "@/engine/core/matchIterator"
import { resolvePower } from "@/engine/core/power"
import { teamFormation } from "@/engine/simulation/tactics"
import { extraTimeGoalsOf } from "@/engine/simulation/knockout"
import { unavailablePlayersByMatch, type InjuryAvailability } from "@/engine/simulation/injuries"
import { computeFatigueByPlayer } from "@/engine/simulation/fatigue"
import {
  isFatigueFactorEnabled,
  isInjuryFatigueImpactEnabled,
} from "@/engine/simulation/simulation"
import { buildLineup } from "./lineup"
import { generateMatchStats } from "./generate"
import { claimWatchedMatch, pendingKey } from "./pending"
import { packStats, type PackedStats } from "./packStats"

function squadsByTeam(players: Player[]): Map<string, Player[]> {
  const map = new Map<string, Player[]>()
  for (const player of players) {
    const squad = map.get(player.teamId)
    if (squad) squad.push(player)
    else map.set(player.teamId, [player])
  }
  return map
}

/** One match still missing its report — everything `generateMatchStats` needs, flattened to plain data so it can cross a `postMessage`. */
export interface PendingStatsJob {
  matchId: string
  leg: 1 | 2
  homeId: string
  awayId: string
  homeGoals: number
  awayGoals: number
  extraTime?: { home: number; away: number }
  penHome?: number
  penAway?: number
  /** Dismissals the score was simulated with; replayed rather than re-rolled. */
  reds?: RedCard[]
  /**
   * Player ids ruled out of this match by an injury picked up earlier in
   * the tournament — see engine/simulation/injuries.ts. Filtered out of both squads
   * before a lineup is built for either side, so an injured player is
   * never selected, starting or off the bench.
   */
  unavailableHomeIds?: string[]
  unavailableAwayIds?: string[]
  /**
   * How tired each side's players are, snapshotted before the sweep the same
   * way `unavailableHomeIds`/`unavailableAwayIds` are — see engine/simulation/fatigue.ts.
   * A plain record rather than a `Map` only for symmetry with the rest of
   * this flattened, `postMessage`-safe shape.
   */
  homeFatigue?: Record<string, number>
  awayFatigue?: Record<string, number>
}

export interface StatsJobResult {
  matchId: string
  leg: 1 | 2
  /** Packed here, in whichever thread rolled it, so a worker's reply is small too. */
  stats: PackedStats
  /**
   * The score this report was generated for. A worker batch (see
   * `statsWorkerClient.ts`) can take long enough for the same match to be
   * re-edited before it replies — `applyStatsResults` checks this against
   * the live result so a stale report from the old score never gets
   * attached to a result that has since changed.
   */
  home: number
  away: number
  penHome?: number
  penAway?: number
}

function toRecord(m: Map<string, number> | undefined): Record<string, number> | undefined {
  return m?.size ? Object.fromEntries(m) : undefined
}

function jobFor(
  entry: MatchEntry,
  availability?: InjuryAvailability,
  fatigueByTeam?: Map<string, Map<string, number>>
): PendingStatsJob | null {
  const result = entry.result
  if (!result || isBye(entry)) return null
  const leg = "leg" in entry.source ? entry.source.leg : 1
  const extraTime = extraTimeGoalsOf(result)
  const homeFatigue = toRecord(fatigueByTeam?.get(entry.homeId as string))
  const awayFatigue = toRecord(fatigueByTeam?.get(entry.awayId as string))
  return {
    matchId: entry.match.id,
    leg,
    homeId: entry.homeId as string,
    awayId: entry.awayId as string,
    homeGoals: result.home,
    awayGoals: result.away,
    ...(extraTime ? { extraTime } : {}),
    ...(result.penHome !== undefined && result.penAway !== undefined
      ? { penHome: result.penHome, penAway: result.penAway }
      : {}),
    ...(result.reds ? { reds: result.reds } : {}),
    ...(availability?.unavailableHomeIds.length
      ? { unavailableHomeIds: availability.unavailableHomeIds }
      : {}),
    ...(availability?.unavailableAwayIds.length
      ? { unavailableAwayIds: availability.unavailableAwayIds }
      : {}),
    ...(homeFatigue ? { homeFatigue } : {}),
    ...(awayFatigue ? { awayFatigue } : {}),
  }
}

/**
 * Every team's players and how tired each of them is, snapshotted once
 * before a sweep — the same "computed once, ahead of the batch" approximation
 * `unavailablePlayersByMatch` already makes for injuries.
 */
function fatigueByTeamSnapshot(
  t: Tournament,
  teamIds: Iterable<string>
): Map<string, Map<string, number>> {
  // One pass over the history, bucketed by the teams that need a reading —
  // filtering the whole list once per team is quadratic in a big league.
  const historyByTeam = new Map<string, FatigueHistory[]>()
  for (const id of teamIds) historyByTeam.set(id, [])
  for (const e of playedMatches(t)) {
    const match = { homeId: e.homeId, awayId: e.awayId, result: e.result }
    if (e.homeId) historyByTeam.get(e.homeId)?.push(match)
    if (e.awayId) historyByTeam.get(e.awayId)?.push(match)
  }
  const map = new Map<string, Map<string, number>>()
  for (const [id, history] of historyByTeam) map.set(id, computeFatigueByPlayer(id, history))
  return map
}

type FatigueHistory = Parameters<typeof computeFatigueByPlayer>[1][number]

/**
 * Claim stats for anything that was watched live — the report was already
 * generated and played on screen, so this reuses it instead of rolling
 * another one. The stash is an in-memory, main-thread-only map, so this
 * step can never move to a worker.
 *
 * Returns true when something was written.
 */
export function claimWatchedStats(t: Tournament): boolean {
  let changed = false
  forEachMatch(t, (entry) => {
    const result = entry.result
    if (!result || isBye(entry) || result.stats !== undefined) return
    const leg = "leg" in entry.source ? entry.source.leg : 1
    const watched = claimWatchedMatch(pendingKey(entry.match.id, leg), result)
    if (watched) {
      result.stats = packStats(watched)
      changed = true
    }
  })
  return changed
}

/**
 * Every played match still missing a report after the watched-stash claim —
 * the ones actually worth generating. Plain data only, so the caller is free
 * to hand the list to a worker instead of generating on the main thread.
 */
export function pendingStatsJobs(
  t: Tournament,
  /** `${matchId}:${leg}` keys already handed to a worker and not yet back. */
  inFlight?: ReadonlySet<string>
): PendingStatsJob[] {
  // Every store action sweeps its tournament, and most find nothing to do. The
  // injury and fatigue snapshots below read every played match's report, which
  // means decoding them all — so look for work with a cheap pass first.
  const pendingTeams = new Set<string>()
  forEachMatch(t, (entry) => {
    if (!entry.result || entry.result.stats !== undefined || isBye(entry)) return
    const leg = "leg" in entry.source ? entry.source.leg : 1
    if (inFlight?.has(`${entry.match.id}:${leg}`)) return
    if (entry.homeId) pendingTeams.add(entry.homeId)
    if (entry.awayId) pendingTeams.add(entry.awayId)
  })
  if (!pendingTeams.size) return []

  // One pass over the whole tournament's history, snapshotted before any of
  // these jobs run — the same "computed once per sweep" approximation
  // fixtureAdjustments already makes for form and discipline. See
  // engine/simulation/injuries.ts for what that trades away.
  const availabilityByKey = unavailablePlayersByMatch(t)
  const fatigueByTeam =
    isFatigueFactorEnabled() || isInjuryFatigueImpactEnabled()
      ? fatigueByTeamSnapshot(t, pendingTeams)
      : undefined

  const jobs: PendingStatsJob[] = []
  forEachMatch(t, (entry) => {
    if (entry.result?.stats !== undefined) return
    const leg = "leg" in entry.source ? entry.source.leg : 1
    if (inFlight?.has(`${entry.match.id}:${leg}`)) return
    const job = jobFor(entry, availabilityByKey.get(`${entry.match.id}:${leg}`), fatigueByTeam)
    if (job) jobs.push(job)
  })
  return jobs
}

/** Teams and squads by id, built once for a whole batch of jobs. */
interface JobLookups {
  teamLookup: Map<string, Team>
  squads: Map<string, Player[]>
}

function jobLookups(teams: Team[], players: Player[]): JobLookups {
  return {
    teamLookup: new Map(teams.map((team) => [team.id, team])),
    squads: squadsByTeam(players),
  }
}

/**
 * Roll the reports for a batch of jobs. Same as mapping `computeStatsForJob`,
 * but the roster is indexed once rather than once per job — a "Simulate All"
 * of a big league is thousands of jobs over thousands of players.
 */
export function computeStatsForJobs(
  jobs: PendingStatsJob[],
  teams: Team[],
  players: Player[]
): StatsJobResult[] {
  const lookups = jobLookups(teams, players)
  return jobs.map((job) => statsForJob(job, lookups))
}

/** Roll the report for one pending job. Pure — safe to run on a worker thread. */
export function computeStatsForJob(
  job: PendingStatsJob,
  teams: Team[],
  players: Player[]
): StatsJobResult {
  return statsForJob(job, jobLookups(teams, players))
}

function statsForJob(job: PendingStatsJob, { teamLookup, squads }: JobLookups): StatsJobResult {
  const homeTeam = teamLookup.get(job.homeId)
  const awayTeam = teamLookup.get(job.awayId)

  // Ruled out entirely for this match — neither starting nor a bench option,
  // exactly like a player who was never registered to the squad.
  const homeOut = new Set(job.unavailableHomeIds)
  const awayOut = new Set(job.unavailableAwayIds)
  const homeSquad = (squads.get(job.homeId) ?? []).filter((p) => !homeOut.has(p.id))
  const awaySquad = (squads.get(job.awayId) ?? []).filter((p) => !awayOut.has(p.id))

  const homeFatigue = job.homeFatigue ? new Map(Object.entries(job.homeFatigue)) : undefined
  const awayFatigue = job.awayFatigue ? new Map(Object.entries(job.awayFatigue)) : undefined

  const stats = generateMatchStats({
    homeLineup: buildLineup(
      homeSquad,
      Math.random,
      teamFormation(homeTeam),
      [],
      false,
      homeFatigue
    ),
    awayLineup: buildLineup(
      awaySquad,
      Math.random,
      teamFormation(awayTeam),
      [],
      false,
      awayFatigue
    ),
    homePower: resolvePower(homeTeam),
    awayPower: resolvePower(awayTeam),
    homeGoals: job.homeGoals,
    awayGoals: job.awayGoals,
    ...(job.extraTime ? { extraTime: job.extraTime } : {}),
    ...(job.penHome !== undefined && job.penAway !== undefined
      ? { penHome: job.penHome, penAway: job.penAway }
      : {}),
    ...(job.reds ? { reds: job.reds } : {}),
    homeSquad,
    awaySquad,
    ...(homeFatigue ? { homeFatigue } : {}),
    ...(awayFatigue ? { awayFatigue } : {}),
  })

  return {
    matchId: job.matchId,
    leg: job.leg,
    stats: packStats(stats),
    home: job.homeGoals,
    away: job.awayGoals,
    ...(job.penHome !== undefined && job.penAway !== undefined
      ? { penHome: job.penHome, penAway: job.penAway }
      : {}),
  }
}

/** Write generated reports back onto the tournament's own (reactive) matches. */
export function applyStatsResults(t: Tournament, results: StatsJobResult[]): void {
  if (!results.length) return
  const byKey = new Map(results.map((r) => [`${r.matchId}:${r.leg}`, r]))
  forEachMatch(t, (entry) => {
    const result = entry.result
    if (!result || result.stats !== undefined) return
    const leg = "leg" in entry.source ? entry.source.leg : 1
    const r = byKey.get(`${entry.match.id}:${leg}`)
    if (!r) return
    // The score this was generated for must still match what's on the
    // match — otherwise it was re-edited while this report was in flight
    // (a worker batch, e.g. "Simulate All", is the only path slow enough
    // for that to happen) and the report is for a result that no longer
    // exists. Leave it missing; the next sweep will generate a fresh one.
    if (result.home !== r.home || result.away !== r.away) return
    if ((result.penHome ?? null) !== (r.penHome ?? null)) return
    if ((result.penAway ?? null) !== (r.penAway ?? null)) return
    result.stats = r.stats
  })
}

/**
 * Generate stats for every played match that does not have them yet.
 * Returns true when something was written, so callers can skip work.
 *
 * Synchronous, main-thread version — used by tests and by anything without
 * a Worker to hand the heavy lifting to. `ensureStatsFor` in the tournament
 * store uses the split (`claimWatchedStats` + `pendingStatsJobs` +
 * `computeStatsForJob`) instead, so score saves don't block on it.
 */
export function ensureMatchStats(t: Tournament, teams: Team[], players: Player[]): boolean {
  const watchedChanged = claimWatchedStats(t)
  const jobs = pendingStatsJobs(t)
  if (!jobs.length) return watchedChanged
  applyStatsResults(t, computeStatsForJobs(jobs, teams, players))
  return true
}

/**
 * One-time upgrade pass. Every match already played when v2.2.0 first
 * runs is stamped `null` — no events are invented for history the user
 * played under the old engine. After this, `undefined` unambiguously
 * means "played under the new engine, needs generating".
 */
export function markLegacyMatchStats(t: Tournament): void {
  forEachMatch(t, (entry) => {
    if (entry.result && entry.result.stats === undefined) entry.result.stats = null
  })
}
