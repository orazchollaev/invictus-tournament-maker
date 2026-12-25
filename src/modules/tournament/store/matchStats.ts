// modules/tournament/store/matchStats.ts
//
// Match reports (scorers, cards, ratings) for results the actions commit.
import type { Ref } from "vue"
import {
  applyStatsResults,
  claimWatchedStats,
  computeStatsForJobs,
  markLegacyMatchStats,
  pendingStatsJobs,
} from "@/domain"
import { generateStatsInWorker } from "@/domain/events/statsWorkerClient"
import type { Player } from "@/domain/types/player"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import type { Mutate } from "./transaction"

/**
 * Fill in match events for anything just played. Results are committed
 * from a dozen actions across every slice, so rather than teach each one
 * about players, every action is wrapped and the tournament it touched is
 * swept afterwards. The sweep skips matches that already have stats, so
 * the repeat cost is one pass over the match list.
 *
 * The claim step (reusing a report already rolled in the live window) is
 * cheap and stays on the main thread.
 *
 * Generating a report from scratch measures under a millisecond even for
 * a full squad — a single save's worth of that is cheaper than a worker
 * round trip (structured clone + postMessage + scheduling), so it runs
 * right here. A worker only pays for itself once a sweep turns up a
 * batch worth off-thread — "Simulate All" filling in a whole bracket's
 * worth of reports at once, say — which is the case this threshold
 * routes there instead.
 */
const WORKER_WORTHWHILE_JOBS = 8

export function useMatchStats(
  working: Ref<Tournament[]>,
  mutate: Mutate,
  getTeams: () => Team[],
  getPlayers: () => Player[]
) {
  /**
   * `${matchId}:${leg}` keys a worker is still rolling. A match stays without
   * stats until the reply lands, so without this every action in between
   * (any of them sweeps) re-sent the same hundreds of jobs.
   */
  const statsInFlight = new Set<string>()

  function ensureStatsFor(tournamentId: string) {
    mutate(tournamentId, () => sweepStats(tournamentId))
  }

  function sweepStats(tournamentId: string) {
    const t = working.value.find((x) => x.id === tournamentId)
    if (!t) return
    claimWatchedStats(t)
    const jobs = pendingStatsJobs(t, statsInFlight)
    if (!jobs.length) return

    const teams = getTeams()
    const players = getPlayers()

    if (jobs.length < WORKER_WORTHWHILE_JOBS) {
      applyStatsResults(t, computeStatsForJobs(jobs, teams, players))
      return
    }

    const keys = jobs.map((job) => `${job.matchId}:${job.leg}`)
    for (const key of keys) statsInFlight.add(key)
    generateStatsInWorker(jobs, teams, players).then((results) => {
      for (const key of keys) statsInFlight.delete(key)
      mutate(tournamentId, () => {
        const target = working.value.find((x) => x.id === tournamentId)
        if (target) applyStatsResults(target, results)
      })
    })
  }

  /**
   * One-time upgrade pass: stamp every match already played before v2.2.0
   * so the sweep never invents events for history the user played under the
   * old engine. Runs after the persisted state has hydrated.
   */
  function migrateLegacyMatchStats(statsMigrated: Ref<boolean>) {
    if (statsMigrated.value) return
    // Isolated per tournament: one record with an unexpected shape (bad
    // data from an old build, a partial write) must not stop the rest of
    // the archive from being stamped, or the app from mounting at all —
    // see the try/catch around this call in main.ts.
    for (const { id } of working.value) {
      try {
        // Through `mutate`, so a tournament that got stamped is marked unsaved.
        mutate(id, () => {
          const t = working.value.find((x) => x.id === id)
          if (t) markLegacyMatchStats(t)
        })
      } catch {}
    }
    statsMigrated.value = true
  }

  return { ensureStatsFor, sweepStats, migrateLegacyMatchStats }
}
