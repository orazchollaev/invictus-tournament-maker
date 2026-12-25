import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import { resolvePower } from "@/domain"
import { adjustedTeams } from "@/data/tournament/store/helpers"

/**
 * The teams with the power a simulation on the main thread would play them
 * at: the tournament's own power adjustments, then the installed power
 * resolver (player power, when that setting is on). A Monte Carlo worker has
 * its own copy of the engine with no resolver, so it gets these baked in.
 */
export function effectiveTeams(tournament: Tournament, teams: Team[]): Team[] {
  return adjustedTeams(teams, tournament).map((team) => {
    const power = resolvePower(team)
    return power === team.power ? team : { ...team, power }
  })
}
