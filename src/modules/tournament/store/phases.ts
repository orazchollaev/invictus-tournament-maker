// modules/tournament/store/phases.ts
//
// The custom format's result entry and simulation, one action per thing the UI
// can do to a phase. Every action takes the tournament id first and the phase
// id second: the first because the store's stats sweep and manager guard read
// it off argument zero, the second because a custom tournament has as many
// group stages, tables and brackets as the user drew.
//
// No fixture rules live here. Each action resolves the phase's container into
// the matching engine host and hands off — the same helpers the fixed formats
// use, on a phase's arrays instead of the tournament's.
import type { Ref } from "vue"
import type { Tournament } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import {
  customWinnerId,
  isPhaseComplete,
  phaseEntrantCount,
  refreshPhaseStatuses,
  reopenPhase as reopenPhaseInEngine,
  seedPhaseFrom,
  setPhaseEntrants as setPhaseEntrantsInEngine,
  topoOrder,
} from "@/domain"
import { adjustedTeams, enforceDrawRules } from "./helpers"
import { usePhaseContext } from "./phaseContext"
import { usePhaseKnockoutActions } from "./phaseKnockouts"
import { usePhaseTableActions } from "./phaseTables"

export function usePhasesActions(tournaments: Ref<Tournament[]>, getTeams: () => Team[]) {
  const { getT, withPhase } = usePhaseContext(tournaments, getTeams)
  const tables = usePhaseTableActions(withPhase)
  const knockouts = usePhaseKnockoutActions(withPhase)
  const { simAllPhaseGroups, simAllPhaseLeague } = tables
  const { simAllPhaseBracket } = knockouts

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
      if (phase.groups) simAllPhaseGroups(tournamentId, phase.id)
      else if (phase.league) simAllPhaseLeague(tournamentId, phase.id)
      else if (phase.rounds) simAllPhaseBracket(tournamentId, phase.id)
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
        if (phase.groups) simAllPhaseGroups(tournamentId, phase.id)
        else if (phase.league) simAllPhaseLeague(tournamentId, phase.id)
        else if (phase.rounds) simAllPhaseBracket(tournamentId, phase.id)
        if (isPhaseComplete(phase)) progressed = true
        // A phase the manager is still playing in stops the whole run: the rest
        // of the graph depends on a result only the user can enter.
        if (t.manager && !isPhaseComplete(phase)) return
      }
      if (!progressed) return
    }
  }

  return {
    ...tables,
    ...knockouts,
    advancePhase,
    setPhaseEntrants,
    advancePhaseManual,
    reopenPhase,
    simAllActivePhases,
    simulateCustomTournament,
  }
}
