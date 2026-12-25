import type { Ref } from "vue"
import type { LegMode, MatchResult, Tournament } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import {
  uid,
  updateThirdPlaceSlotsIn,
  simulateMatch,
  decideLeg2Result,
  simulateThirdPlaceTie,
  applyThirdPlaceLegMode,
  tournamentAdjustments,
} from "@/domain"
import { adjustedTeams } from "./helpers"

export function useThirdPlaceActions(tournaments: Ref<Tournament[]>, getTeams: () => Team[]) {
  function getT(tournamentId: string) {
    return tournaments.value.find((t) => t.id === tournamentId)
  }

  function toggleThirdPlace(tournamentId: string) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t || t.rounds.length < 2) return
    if (t.hasThirdPlace) {
      t.hasThirdPlace = false
      t.thirdPlaceMatch = undefined
    } else {
      t.hasThirdPlace = true
      t.thirdPlaceMatch = { id: uid(), homeId: null, awayId: null, result: null }
      applyThirdPlaceLegMode(t.thirdPlaceMatch, t)
      updateThirdPlaceSlotsIn(t)
    }
  }

  function setThirdPlaceLegMode(tournamentId: string, mode: LegMode) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t) return
    if (t.thirdPlaceMatch?.result || t.thirdPlaceMatch?.leg2Result) return
    t.thirdPlaceLegMode = mode
    applyThirdPlaceLegMode(t.thirdPlaceMatch, t)
    if (mode !== "double" && t.thirdPlaceMatch) t.thirdPlaceMatch.leg2Result = undefined
  }

  /** Mirrors `commitResult` in the bracket slice — see the note there on why. */
  function commitThirdPlaceResult(t: Tournament, result: MatchResult) {
    if (!t.thirdPlaceMatch) return
    t.thirdPlaceMatch.result = result
    // Editing leg 1 of a double-leg match resets leg 2 (mirrors bracket setResult)
    if (t.thirdPlaceMatch.leg2Result !== undefined) t.thirdPlaceMatch.leg2Result = null
  }

  function setThirdPlaceResult(
    tournamentId: string,
    home: number,
    away: number,
    penHome?: number,
    penAway?: number
  ) {
    const t = getT(tournamentId)
    if (!t?.thirdPlaceMatch) return
    commitThirdPlaceResult(t, {
      home,
      away,
      ...(penHome !== undefined && penAway !== undefined ? { penHome, penAway } : {}),
    })
  }

  function setThirdPlaceLeg2Result(
    tournamentId: string,
    home: number,
    away: number,
    penHome?: number,
    penAway?: number
  ) {
    const t = getT(tournamentId)
    if (!t?.thirdPlaceMatch) return
    if (t.thirdPlaceMatch.leg2Result === undefined) return // not a double-leg match
    t.thirdPlaceMatch.leg2Result = {
      home,
      away,
      ...(penHome !== undefined && penAway !== undefined ? { penHome, penAway } : {}),
    }
  }

  function clearThirdPlaceResult(tournamentId: string) {
    const t = getT(tournamentId)
    if (!t?.thirdPlaceMatch) return
    t.thirdPlaceMatch.result = null
    // Leg 1 owns the tie, so clearing it drops leg 2 as well (mirrors bracket clearResult)
    if (t.thirdPlaceMatch.leg2Result !== undefined) t.thirdPlaceMatch.leg2Result = null
  }

  function clearThirdPlaceLeg2Result(tournamentId: string) {
    const t = getT(tournamentId)
    if (!t?.thirdPlaceMatch || t.thirdPlaceMatch.leg2Result === undefined) return
    t.thirdPlaceMatch.leg2Result = null
  }

  function simulateThirdPlaceLeg1(tournamentId: string) {
    const t = getT(tournamentId)
    if (!t?.thirdPlaceMatch) return
    const m = t.thirdPlaceMatch
    if (!m.homeId || !m.awayId || m.leg2Result === undefined) return
    m.result = simulateMatch(
      m,
      adjustedTeams(getTeams(), t),
      tournamentAdjustments(t),
      t.homeAdvantage
    )
    m.leg2Result = null
  }

  function simulateThirdPlaceLeg2(tournamentId: string) {
    const t = getT(tournamentId)
    if (!t?.thirdPlaceMatch) return
    const m = t.thirdPlaceMatch
    if (!m.homeId || !m.awayId || !m.result || m.leg2Result === undefined) return
    m.leg2Result = decideLeg2Result(
      m,
      adjustedTeams(getTeams(), t),
      tournamentAdjustments(t),
      t.homeAdvantage
    )
  }

  function simulateThirdPlace(tournamentId: string) {
    const t = getT(tournamentId)
    if (!t?.thirdPlaceMatch) return
    simulateThirdPlaceTie(t, adjustedTeams(getTeams(), t), tournamentAdjustments(t))
  }

  return {
    toggleThirdPlace,
    setThirdPlaceLegMode,
    setThirdPlaceResult,
    setThirdPlaceLeg2Result,
    clearThirdPlaceResult,
    clearThirdPlaceLeg2Result,
    simulateThirdPlace,
    simulateThirdPlaceLeg1,
    simulateThirdPlaceLeg2,
  }
}
