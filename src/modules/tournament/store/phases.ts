// modules/tournament/store/phases.ts
//
// Moving a custom tournament through its graph: starting a phase, reopening
// one, and playing the graph out. Results inside a phase go through ./play.ts.
import type { Ref } from "vue"
import type { Tournament, TournamentPhase } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import {
  customWinnerId,
  isPhaseComplete,
  phaseEntrantCount,
  refreshPhaseStatuses,
  reopenPhase as reopenPhaseInEngine,
  seedPhaseFrom,
  setPhaseEntrants as setPhaseEntrantsInEngine,
  stageOfPhase,
  topoOrder,
} from "@/domain"
import { adjustedTeams, enforceDrawRules } from "./helpers"
import type { usePlayActions } from "./play"

export function usePhasesActions(
  tournaments: Ref<Tournament[]>,
  getTeams: () => Team[],
  play: Pick<ReturnType<typeof usePlayActions>, "simulateStage">
) {
  function getT(tournamentId: string) {
    return tournaments.value.find((t) => t.id === tournamentId)
  }

  function simulatePhase(tournamentId: string, phase: TournamentPhase) {
    const stage = stageOfPhase(phase)
    if (stage) play.simulateStage(tournamentId, stage)
  }

  /**
   * Starts the named phase from whatever its sources produced. This is the
   * manual step the header's Advance button drives: a phase transition is a
   * draw, so it is never taken automatically — see the note on syncManagerWeek
   * in the store root.
   */
  function advancePhase(tournamentId: string, phaseId: string): boolean {
    const t = getT(tournamentId)
    if (!t) return false
    const seeded = seedPhaseFrom(t, phaseId, adjustedTeams(getTeams(), t))
    if (seeded) {
      refreshPhaseStatuses(t)
      enforceDrawRules(t, getTeams())
      t.winnerId = customWinnerId(t)
    }
    return seeded
  }

  /**
   * Picks the teams that join a phase directly. Done right before the phase is
   * advanced into, so the draw that follows already has them in its pots.
   */
  function setPhaseEntrants(tournamentId: string, phaseId: string, teamIds: string[]): boolean {
    const t = getT(tournamentId)
    return t ? setPhaseEntrantsInEngine(t, phaseId, teamIds) : false
  }

  /**
   * The same step, taking the order a draw ceremony produced rather than the
   * phase's configured seeding — the counterpart of advanceToBracketManual.
   */
  function advancePhaseManual(
    tournamentId: string,
    phaseId: string,
    orderedIds: string[]
  ): boolean {
    const t = getT(tournamentId)
    if (!t) return false
    const seeded = seedPhaseFrom(t, phaseId, adjustedTeams(getTeams(), t), orderedIds)
    if (seeded) {
      refreshPhaseStatuses(t)
      t.winnerId = customWinnerId(t)
    }
    return seeded
  }

  /**
   * Makes a phase's results editable again after later ones were drawn from it.
   * Those later phases go back to waiting, results and all. Not offered while a
   * side is managed: its own matches would be among what is thrown away.
   */
  function reopenPhase(tournamentId: string, phaseId: string): boolean {
    const t = getT(tournamentId)
    return t && !t.manager ? reopenPhaseInEngine(t, phaseId) : false
  }

  /**
   * Plays out every phase that has already been started, and stops there.
   *
   * Deliberately does not advance into a pending phase: that transition is a
   * draw the user is meant to watch, which is the same line the fixed formats
   * draw at group -> bracket. Manager mode's auto-settle uses this, so a saved
   * result finishes the stage around the user without skipping past the next
   * one being drawn.
   */
  function simAllActivePhases(tournamentId: string) {
    const t = getT(tournamentId)
    if (!t?.phases?.length) return
    for (const phase of t.phases) {
      if (phase.status === "pending" || isPhaseComplete(phase)) continue
      simulatePhase(tournamentId, phase)
    }
  }

  /**
   * One "Simulate All" over the whole graph: play each phase out in dependency
   * order, advancing into the next as soon as its sources are settled.
   *
   * The loop repeats until nothing changes rather than walking the order once,
   * because seeding a phase can make a later one advancable in the same pass.
   */
  function simulateCustomTournament(tournamentId: string) {
    const t = getT(tournamentId)
    if (!t?.phases?.length) return
    const order = topoOrder(t.phases, t.phaseEdges ?? [])
    if (!order) return

    // One iteration per phase is always enough to reach the end of the chain;
    // the guard is only there so a graph that somehow stops progressing cannot
    // spin forever.
    for (let pass = 0; pass < order.length + 1; pass++) {
      let progressed = false
      for (const phase of order) {
        if (phase.status === "pending") {
          // Who joins a phase directly is the user's call, made when it starts —
          // so the run stops in front of it rather than reusing an old pick.
          if (phaseEntrantCount(phase) > 0) continue
          if (advancePhase(tournamentId, phase.id)) progressed = true
          else continue
        }
        if (isPhaseComplete(phase)) continue
        simulatePhase(tournamentId, phase)
        if (isPhaseComplete(phase)) progressed = true
        // A phase the manager is still playing in stops the whole run: the rest
        // of the graph depends on a result only the user can enter.
        if (t.manager && !isPhaseComplete(phase)) return
      }
      if (!progressed) return
    }
  }

  return {
    advancePhase,
    setPhaseEntrants,
    advancePhaseManual,
    reopenPhase,
    simAllActivePhases,
    simulateCustomTournament,
  }
}
