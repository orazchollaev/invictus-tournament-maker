import type { Ref } from "vue"
import type { Tournament } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import { allGroupsDone, seedBracketFromGroups } from "@/domain"
import { enforceDrawRules, makeWithTournament } from "./helpers"

/** From a finished group stage to its bracket. Results go through ./play.ts. */
export function useGroupActions(tournaments: Ref<Tournament[]>, getTeams: () => Team[]) {
  const withTournament = makeWithTournament(tournaments)

  function advanceToBracket(tournamentId: string) {
    withTournament(tournamentId, (t) => {
      if (!t.groups || !allGroupsDone(t)) return
      seedBracketFromGroups(t, getTeams(), t.playoffSeedMode ?? "cross")
      enforceDrawRules(t, getTeams())
    })
  }

  function advanceToBracketManual(tournamentId: string, orderedIds: string[]) {
    withTournament(tournamentId, (t) => {
      if (!t.groups || !allGroupsDone(t)) return
      seedBracketFromGroups(t, getTeams(), "manual", orderedIds)
    })
  }

  return { advanceToBracket, advanceToBracketManual }
}
