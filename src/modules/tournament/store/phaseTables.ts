// modules/tournament/store/phaseTables.ts
//
// Results and simulation in a custom tournament's group, league and Swiss phases.
import {
  clearGroupMatchResult,
  clearLeagueMatchResult,
  groupHostOf,
  leagueHostOf,
  setGroupMatchResult,
  setLeagueMatchResult,
  simulateAllGroups,
  simulateAllLeague,
  simulateGroup,
  simulateGroupMatch,
  simulateGroupWeek,
  simulateLeagueMatch,
  simulateLeagueMatchday,
  simulateWeek,
} from "@/domain"
import type { WithPhase } from "./phaseContext"

export function usePhaseTableActions(withPhase: WithPhase) {
  // ─── Group phases ──────────────────────────────────────────────

  function setPhaseGroupResult(
    tournamentId: string,
    phaseId: string,
    groupIdx: number,
    matchIdx: number,
    home: number,
    away: number
  ) {
    withPhase(tournamentId, phaseId, (phase) => {
      if (!phase.groups) return
      setGroupMatchResult(groupHostOf(phase), groupIdx, matchIdx, home, away)
    })
  }

  function clearPhaseGroupResult(
    tournamentId: string,
    phaseId: string,
    groupIdx: number,
    matchIdx: number
  ) {
    withPhase(tournamentId, phaseId, (phase) => {
      if (!phase.groups) return
      clearGroupMatchResult(groupHostOf(phase), groupIdx, matchIdx)
    })
  }

  function simPhaseGroupMatch(
    tournamentId: string,
    phaseId: string,
    groupIdx: number,
    matchIdx: number
  ) {
    withPhase(tournamentId, phaseId, (phase, t, teams) => {
      if (!phase.groups) return
      simulateGroupMatch(groupHostOf(phase, t), groupIdx, matchIdx, teams)
    })
  }

  function simPhaseGroup(tournamentId: string, phaseId: string, groupIdx: number) {
    withPhase(tournamentId, phaseId, (phase, t, teams) => {
      if (!phase.groups) return
      simulateGroup(groupHostOf(phase, t), groupIdx, teams)
    })
  }

  function simPhaseGroupWeek(tournamentId: string, phaseId: string, groupIdx: number): number {
    return (
      withPhase(tournamentId, phaseId, (phase, t, teams) => {
        if (!phase.groups) return -1
        return simulateGroupWeek(groupHostOf(phase, t), groupIdx, teams)
      }) ?? -1
    )
  }

  /** The same week across every group of the phase — one matchday of the stage. */
  function simPhaseWeek(tournamentId: string, phaseId: string): number {
    return (
      withPhase(tournamentId, phaseId, (phase, t, teams) => {
        if (!phase.groups) return -1
        return simulateWeek(groupHostOf(phase, t), teams)
      }) ?? -1
    )
  }

  function simAllPhaseGroups(tournamentId: string, phaseId: string) {
    withPhase(tournamentId, phaseId, (phase, t, teams) => {
      if (!phase.groups) return
      simulateAllGroups(groupHostOf(phase, t), teams)
    })
  }

  // ─── League and Swiss phases ───────────────────────────────────

  function setPhaseLeagueResult(
    tournamentId: string,
    phaseId: string,
    matchdayIdx: number,
    matchIdx: number,
    home: number,
    away: number
  ) {
    withPhase(tournamentId, phaseId, (phase) => {
      if (!phase.league) return
      setLeagueMatchResult(leagueHostOf(phase), matchdayIdx, matchIdx, home, away)
    })
  }

  function clearPhaseLeagueResult(
    tournamentId: string,
    phaseId: string,
    matchdayIdx: number,
    matchIdx: number
  ) {
    withPhase(tournamentId, phaseId, (phase) => {
      if (!phase.league) return
      clearLeagueMatchResult(leagueHostOf(phase), matchdayIdx, matchIdx)
    })
  }

  function simPhaseLeagueMatch(
    tournamentId: string,
    phaseId: string,
    matchdayIdx: number,
    matchIdx: number
  ) {
    withPhase(tournamentId, phaseId, (phase, t, teams) => {
      if (!phase.league) return
      simulateLeagueMatch(leagueHostOf(phase, t), matchdayIdx, matchIdx, teams)
    })
  }

  function simPhaseLeagueMatchday(tournamentId: string, phaseId: string, matchdayIdx: number) {
    withPhase(tournamentId, phaseId, (phase, t, teams) => {
      if (!phase.league) return
      simulateLeagueMatchday(leagueHostOf(phase, t), matchdayIdx, teams)
    })
  }

  function simAllPhaseLeague(tournamentId: string, phaseId: string) {
    withPhase(tournamentId, phaseId, (phase, t, teams) => {
      if (!phase.league) return
      simulateAllLeague(leagueHostOf(phase, t), teams)
    })
  }

  return {
    setPhaseGroupResult,
    clearPhaseGroupResult,
    simPhaseGroupMatch,
    simPhaseGroup,
    simPhaseGroupWeek,
    simPhaseWeek,
    simAllPhaseGroups,
    setPhaseLeagueResult,
    clearPhaseLeagueResult,
    simPhaseLeagueMatch,
    simPhaseLeagueMatchday,
    simAllPhaseLeague,
  }
}
