import { ref, toRaw } from "vue"
import type { Tournament } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import type { MonteCarloResult } from "@/domain/simulation/monteCarlo"
import { getSimConfig, getTiebreaker } from "@/domain"
import { effectiveTeams } from "../utils/effectiveTeams"

export function useMonteCarlo() {
  const isRunning = ref(false)
  const progress = ref(0)
  const result = ref<MonteCarloResult | null>(null)
  let worker: Worker | null = null

  function run(
    tournament: Tournament,
    teams: Team[],
    n = 10_000,
    fromCurrent = false
  ): Promise<MonteCarloResult | null> {
    isRunning.value = true
    progress.value = 0
    result.value = null

    worker?.terminate()
    worker = new Worker(
      new URL("../../../domain/simulation/monteCarlo.worker.ts", import.meta.url),
      {
        type: "module",
      }
    )
    const activeWorker = worker

    return new Promise((resolve) => {
      activeWorker.onmessage = (event) => {
        const msg = event.data
        if (msg.type === "progress") {
          progress.value = Math.round((msg.completed / n) * 100)
        } else if (msg.type === "result") {
          result.value = msg.result
          isRunning.value = false
          activeWorker.terminate()
          if (worker === activeWorker) worker = null
          resolve(msg.result)
        }
      }

      activeWorker.onerror = () => {
        isRunning.value = false
        activeWorker.terminate()
        if (worker === activeWorker) worker = null
        resolve(null)
      }

      // tournament/teams are Vue reactive proxies — postMessage's structured clone
      // can't clone them directly, so strip reactivity via a plain JSON round-trip.
      // Stringified from the plain objects behind the proxies (much faster on a
      // big tournament), and without the teams' pictures, which the engine never
      // reads. Match reports stay: discipline, fatigue and injuries read them.
      const plainTournament = JSON.parse(JSON.stringify(toRaw(tournament))) as Tournament
      // The worker has no power resolver and never sees the tournament slices that
      // apply power adjustments, so the power every team plays at is baked in here.
      const plainTeams = JSON.parse(
        JSON.stringify(effectiveTeams(toRaw(tournament), toRaw(teams)), (key, value) =>
          key === "image" || key === "crest" ? undefined : value
        )
      ) as Team[]
      // A worker has its own copy of the engine's module state, so the user's
      // simulation settings have to travel with the run or it plays on defaults.
      activeWorker.postMessage({
        type: "run",
        tournament: plainTournament,
        teams: plainTeams,
        n,
        simConfig: getSimConfig(),
        tiebreaker: getTiebreaker(),
        fromCurrent,
      })
    })
  }

  function cancel() {
    if (worker) {
      worker.postMessage({ type: "cancel" })
      worker.terminate()
      worker = null
    }
    isRunning.value = false
  }

  return { isRunning, progress, result, run, cancel }
}
