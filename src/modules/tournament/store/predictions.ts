import type { Ref } from "vue"
import type { PredictionPicks, Tournament } from "@/domain/types/tournament"
import { normalizePicks } from "@/domain"
import { makeWithTournament } from "./helpers"

/** Friends kept per tournament, so the comparison list stays a list. */
const MAX_FRIENDS = 20

/** The predictions game: the user's own picks and friends' pasted ones. */
export function usePredictionActions(tournaments: Ref<Tournament[]>) {
  const withTournament = makeWithTournament(tournaments)

  function setPredictionPicks(tournamentId: string, picks: PredictionPicks) {
    withTournament(tournamentId, (t) => {
      const clean = normalizePicks(picks, t.teamIds)
      t.predictions = { ...t.predictions, picks: clean }
    })
  }

  /** Adds or replaces (by name) a friend's picks. */
  function addPredictionFriend(tournamentId: string, name: string, picks: PredictionPicks) {
    withTournament(tournamentId, (t) => {
      const label = name.trim().slice(0, 40)
      if (!label) return
      const friends = (t.predictions?.friends ?? []).filter((f) => f.name !== label)
      friends.push({ name: label, picks: normalizePicks(picks, t.teamIds) })
      t.predictions = {
        picks: t.predictions?.picks ?? {},
        friends: friends.slice(-MAX_FRIENDS),
      }
    })
  }

  function removePredictionFriend(tournamentId: string, name: string) {
    withTournament(tournamentId, (t) => {
      if (!t.predictions?.friends) return
      const friends = t.predictions.friends.filter((f) => f.name !== name)
      if (friends.length) t.predictions.friends = friends
      else delete t.predictions.friends
    })
  }

  return { setPredictionPicks, addPredictionFriend, removePredictionFriend }
}
