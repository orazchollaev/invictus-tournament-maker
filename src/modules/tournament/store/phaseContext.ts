// modules/tournament/store/phaseContext.ts
import type { Ref } from "vue"
import type { Tournament, TournamentPhase } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import {
  customWinnerId,
  isCustomFormat,
  isPhaseLocked,
  recalcPhase,
  refreshPhaseStatuses,
} from "@/domain"
import { adjustedTeams } from "./helpers"

/** How every phase action reaches its phase; see `withPhase`. */
export function usePhaseContext(tournaments: Ref<Tournament[]>, getTeams: () => Team[]) {
  function getT(tournamentId: string) {
    return tournaments.value.find((t) => t.id === tournamentId)
  }

  /**
   * The one place a phase action starts: find the tournament and the phase, run
   * the body, then bring the phase's tables, every phase's status and the
   * tournament's winner back in step.
   *
   * Doing the bookkeeping here rather than in each action is what keeps a new
   * action from being the one that forgets to re-rank the table it just changed.
   */
  function withPhase<T>(
    tournamentId: string,
    phaseId: string,
    fn: (phase: TournamentPhase, t: Tournament, teams: Team[]) => T
  ): T | undefined {
    const t = getT(tournamentId)
    if (!t) return undefined
    const phase = t.phases?.find((p) => p.id === phaseId)
    if (!phase) return undefined
    // The next phase was drawn from these results; `reopenPhase` undoes that first.
    if (isPhaseLocked(t, phaseId)) return undefined
    const out = fn(phase, t, adjustedTeams(getTeams(), t))
    recalcPhase(phase)
    refreshPhaseStatuses(t)
    // A multi-tier league's promotion play-off is a phase too, but the league's
    // own table decides that tournament's winner — not this.
    if (isCustomFormat(t)) t.winnerId = customWinnerId(t)
    return out
  }

  return { getT, withPhase }
}

export type WithPhase = ReturnType<typeof usePhaseContext>["withPhase"]
