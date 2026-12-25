import type { Ref } from "vue"
import type { LegMode, Tournament } from "@/domain/types/tournament"
import { uid, updateThirdPlaceSlotsIn, applyThirdPlaceLegMode } from "@/domain"
import { makeWithTournament } from "./helpers"

/** Whether there is a third-place tie, and how many legs it has. Results go through ./play.ts. */
export function useThirdPlaceActions(tournaments: Ref<Tournament[]>) {
  const withTournament = makeWithTournament(tournaments)

  function toggleThirdPlace(tournamentId: string) {
    withTournament(tournamentId, (t) => {
      if (t.rounds.length < 2) return
      if (t.hasThirdPlace) {
        t.hasThirdPlace = false
        t.thirdPlaceMatch = undefined
      } else {
        t.hasThirdPlace = true
        t.thirdPlaceMatch = { id: uid(), homeId: null, awayId: null, result: null }
        applyThirdPlaceLegMode(t.thirdPlaceMatch, t)
        updateThirdPlaceSlotsIn(t)
      }
    })
  }

  function setThirdPlaceLegMode(tournamentId: string, mode: LegMode) {
    withTournament(tournamentId, (t) => {
      if (t.thirdPlaceMatch?.result || t.thirdPlaceMatch?.leg2Result) return
      t.thirdPlaceLegMode = mode
      applyThirdPlaceLegMode(t.thirdPlaceMatch, t)
      if (mode !== "double" && t.thirdPlaceMatch) t.thirdPlaceMatch.leg2Result = undefined
    })
  }

  return { toggleThirdPlace, setThirdPlaceLegMode }
}
