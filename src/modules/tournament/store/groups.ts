import type { Ref } from "vue"
import type { Tournament } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import {
  setGroupMatchResult,
  clearGroupMatchResult,
  simulateGroupMatch,
  simulateGroup,
  simulateGroupWeek,
  simulateAllGroups,
  simulateWeek,
  allGroupsDone,
  seedBracketFromGroups,
} from "@/domain"
import { adjustedTeams, enforceDrawRules } from "./helpers"

export function useGroupActions(tournaments: Ref<Tournament[]>, getTeams: () => Team[]) {
  function setGroupResult(
    tournamentId: string,
    groupIdx: number,
    matchIdx: number,
    home: number,
    away: number
  ) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t) return
    setGroupMatchResult(t, groupIdx, matchIdx, home, away)
  }

  function clearGroupResult(tournamentId: string, groupIdx: number, matchIdx: number) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t) return
    clearGroupMatchResult(t, groupIdx, matchIdx)
  }

  function simGroupMatch(tournamentId: string, groupIdx: number, matchIdx: number) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t) return
    simulateGroupMatch(t, groupIdx, matchIdx, adjustedTeams(getTeams(), t))
  }

  function simGroup(tournamentId: string, groupIdx: number) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t) return
    simulateGroup(t, groupIdx, adjustedTeams(getTeams(), t))
  }

  function simAllGroups(tournamentId: string) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t) return
    simulateAllGroups(t, adjustedTeams(getTeams(), t))
  }

  function simGroupWeek(tournamentId: string, groupIdx: number): number {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t) return -1
    return simulateGroupWeek(t, groupIdx, adjustedTeams(getTeams(), t))
  }

  function simWeek(tournamentId: string): number {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t) return -1
    return simulateWeek(t, adjustedTeams(getTeams(), t))
  }

  function advanceToBracket(tournamentId: string) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t || !t.groups) return
    if (!allGroupsDone(t)) return
    seedBracketFromGroups(t, getTeams(), t.playoffSeedMode ?? "cross")
    enforceDrawRules(t, getTeams())
  }

  function advanceToBracketManual(tournamentId: string, orderedIds: string[]) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t || !t.groups) return
    if (!allGroupsDone(t)) return
    seedBracketFromGroups(t, getTeams(), "manual", orderedIds)
  }

  function isGroupsDone(tournamentId: string): boolean {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t) return false
    return allGroupsDone(t)
  }

  return {
    setGroupResult,
    clearGroupResult,
    simGroupMatch,
    simGroup,
    simGroupWeek,
    simAllGroups,
    simWeek,
    advanceToBracket,
    advanceToBracketManual,
    isGroupsDone,
  }
}
