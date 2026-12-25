import { usePlayersStore } from "@/data/players/store"
import { useTournamentStore } from "@/data/tournament/store"
import { useTeamsStore } from "./store"

/**
 * Deletes a club and its players. Refused, returning false, while a tournament
 * still uses it.
 *
 * This is not an action of the teams store because it needs the tournaments,
 * and the tournament store already needs the teams.
 */
export function deleteTeam(id: string): boolean {
  if (useTournamentStore().tournaments.some((t) => t.teamIds.includes(id))) return false
  const teamsStore = useTeamsStore()
  teamsStore.teams = teamsStore.teams.filter((t) => t.id !== id)
  usePlayersStore().removeByTeam(id)
  return true
}
