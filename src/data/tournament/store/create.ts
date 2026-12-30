// data/tournament/store/create.ts
//
// Making a tournament, one action per format. A finished one is added to the
// list, opened, and its id returned.
import type { Ref } from "vue"
import type {
  DrawType,
  LegMode,
  PhaseEdge,
  Tournament,
  TournamentPhase,
} from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import {
  createCustomTournament,
  createLeague,
  createMultiTierLeague,
  createSwissTournament,
  createTournament,
  type CreateSwissOptions,
  type CreateTournamentOptions,
} from "@/domain"
import {
  applyScoring,
  nextSeasonNumber,
  teamsInOrder,
  teamsWithIds,
  type ScoringOptions,
} from "./helpers"

/** What a bracket or a group stage with a bracket can be given beyond its teams. */
export interface CreateOptions
  extends Omit<CreateTournamentOptions, "season" | "orderedTeams">, ScoringOptions {
  /** The order a ceremony or a draw by hand produced. */
  orderedIds?: string[]
  thirdPlaceLegMode?: LegMode
}

export interface CreateLeagueOptions extends ScoringOptions {
  legMode?: LegMode
}

export interface CreateMultiTierOptions extends CreateLeagueOptions {
  promotionCount?: number
  /** Teams in the promotion play-off; 0 for none. */
  promotionPlayoffSize?: number
}

export function deriveDrawType(seeded: boolean, orderedIds?: string[]): DrawType {
  if (orderedIds) return "manual"
  return seeded ? "seeded" : "random"
}

export function useCreateActions(
  tournaments: Ref<Tournament[]>,
  active: Ref<string | null>,
  getTeams: () => Team[]
) {
  const seasonOf = (name: string) => nextSeasonNumber(tournaments.value, name)

  function open(t: Tournament): string {
    // Reusing a name starts that competition's next season, in the same colour.
    const color = tournaments.value.find((x) => x.name === t.name)?.color
    if (color) t.color = color
    tournaments.value.push(t)
    active.value = t.id
    return t.id
  }

  function create(name: string, teamIds: string[], options: CreateOptions = {}): string {
    const { orderedIds, thirdPlaceLegMode, ...shape } = options
    const teams = getTeams()
    const t = createTournament(name, teamsWithIds(teams, teamIds), {
      ...shape,
      season: seasonOf(name),
      orderedTeams: orderedIds && teamsInOrder(teams, orderedIds),
    })
    t.drawType = deriveDrawType(!!options.seeded, orderedIds)
    if (thirdPlaceLegMode) t.thirdPlaceLegMode = thirdPlaceLegMode
    applyScoring(t, options)
    return open(t)
  }

  function createLeagueTournament(
    name: string,
    teamIds: string[],
    options: CreateLeagueOptions = {}
  ): string {
    const t = createLeague(
      name,
      teamsWithIds(getTeams(), teamIds),
      seasonOf(name),
      options.legMode ?? "single"
    )
    applyScoring(t, options)
    return open(t)
  }

  function createMultiTierLeagueTournament(
    name: string,
    tierDefs: Array<{ name: string; teamIds: string[] }>,
    options: CreateMultiTierOptions = {}
  ): string {
    const teams = getTeams()
    const t = createMultiTierLeague(
      name,
      tierDefs.map((tier) => ({ name: tier.name, teams: teamsWithIds(teams, tier.teamIds) })),
      seasonOf(name),
      options.legMode ?? "single",
      options.promotionCount ?? 1,
      options.promotionPlayoffSize ?? 0
    )
    applyScoring(t, options)
    return open(t)
  }

  function createSwiss(name: string, teamIds: string[], options: CreateSwissOptions): string {
    const teams = teamsWithIds(getTeams(), teamIds)
    return open(createSwissTournament(name, teams, seasonOf(name), options))
  }

  /**
   * A custom tournament from a phase graph the user drew. The graph is
   * validated inside the factory, which returns null rather than a tournament
   * that cannot be played — so does this, and the caller keeps its button
   * disabled on the same check.
   */
  function createCustom(
    name: string,
    teamIds: string[],
    graph: { phases: TournamentPhase[]; phaseEdges: PhaseEdge[] },
    /** The order the entry phase's draw ceremony produced, when one was run. */
    entryOrderedIds?: string[]
  ): string | undefined {
    const t = createCustomTournament(name, teamsWithIds(getTeams(), teamIds), {
      phases: graph.phases,
      phaseEdges: graph.phaseEdges,
      season: seasonOf(name),
      entryOrderedIds,
    })
    return t ? open(t) : undefined
  }

  return {
    create,
    createLeagueTournament,
    createMultiTierLeagueTournament,
    createSwiss,
    createCustom,
  }
}
