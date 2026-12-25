// domain/formats/tournament.ts
//
// Builds a new tournament in each fixed format. Seeding a knockout stage from
// group results is in ./seedBracket.ts; the custom format is built in phases/.
import type { Team } from "@/domain/types/team"
import type {
  Group,
  KnockoutStage,
  LeagueTier,
  LegMode,
  Tournament,
} from "@/domain/types/tournament"
import { legModeToCount } from "@/domain/core/legs"
export { legModeToCount }
import { uid, shuffle, groupName } from "@/domain/core/utils"
import { resolvePower } from "@/domain/core/power"
import { blankStanding } from "@/domain/core/standings"
import { buildEmptyBracketRounds, buildPureBracket } from "./bracket"
import { buildGroupFixture } from "./groups"
import { buildLeagueMatchdays } from "./league"
import { DOUBLE_ELIM_MIN_TEAMS, finalizeBracket } from "./doubleElim"

export interface CreateTournamentOptions {
  season?: number
  /** Strong sides are kept apart by power instead of drawn at random. */
  seeded?: boolean
  /** The exact order to draw in, from a ceremony or by hand. */
  orderedTeams?: Team[]
  /** Two or more makes it a group stage followed by a bracket. */
  groupCount?: number
  qualifiersPerGroup?: number
  wildcardCount?: number
  groupLegMode?: LegMode
  knockoutLegMode?: LegMode
  finalLegMode?: LegMode
  roundLegModes?: Partial<Record<KnockoutStage, LegMode>>
  doubleElim?: boolean
}

/** A bracket, or a group stage with a bracket behind it. */
export function createTournament(
  name: string,
  teams: Team[],
  options: CreateTournamentOptions = {}
): Tournament {
  const {
    season = 1,
    seeded = false,
    orderedTeams,
    groupCount = 0,
    groupLegMode = "single",
    knockoutLegMode = "single",
    finalLegMode = "single",
    roundLegModes,
  } = options
  const doubleElim = !!options.doubleElim && teams.length >= DOUBLE_ELIM_MIN_TEAMS
  const legs = { knockoutLegMode, roundLegModes, finalLegMode, doubleElim }
  const shared = {
    winnerId: null,
    ...(doubleElim ? { doubleElim } : {}),
    groupLegMode,
    knockoutLegMode,
    finalLegMode,
    roundLegModes,
    createdAt: Date.now(),
  }

  if (groupCount < 2) {
    const rounds = finalizeBracket(buildPureBracket(teams, seeded, orderedTeams), legs, teams)
    return {
      id: uid(),
      name,
      season,
      format: "bracket",
      teamIds: teams.map((t) => t.id),
      rounds,
      ...shared,
    }
  }

  const groups = drawGroups(teams, groupCount, seeded, orderedTeams, groupLegMode)
  // No group can send more teams through than the smallest one has.
  const smallestGroup = Math.floor(teams.length / groupCount)
  const qualifiersPerGroup = Math.max(1, Math.min(options.qualifiersPerGroup ?? 2, smallestGroup))
  const wildcardCount = Math.min(options.wildcardCount ?? 0, groupCount)
  const qualifierCount = groupCount * qualifiersPerGroup + wildcardCount
  const bracketSize = Math.pow(2, Math.ceil(Math.log2(Math.max(qualifierCount, 2))))
  // Empty-round matches have no home/away yet, so the leg-mode bye check is a
  // no-op here — byes get re-marked once seedBracketFromGroups runs again.
  const rounds = finalizeBracket(buildEmptyBracketRounds(bracketSize), legs, teams)

  return {
    id: uid(),
    name,
    season,
    format: "group+bracket",
    teamIds: teams.map((t) => t.id),
    groups,
    groupsDone: false,
    qualifiersPerGroup,
    wildcardCount: wildcardCount > 0 ? wildcardCount : undefined,
    rounds,
    ...shared,
  }
}

/** Deals the teams out one group at a time and gives each group its fixture. */
function drawGroups(
  teams: Team[],
  groupCount: number,
  seeded: boolean,
  orderedTeams: Team[] | undefined,
  legMode: LegMode
): Group[] {
  const teamIds: string[][] = Array.from({ length: groupCount }, () => [])
  groupDrawOrder(teams, groupCount, seeded, orderedTeams).forEach((team, i) =>
    teamIds[i % groupCount].push(team.id)
  )
  return teamIds.map((ids, g) => ({
    name: groupName(g),
    teamIds: ids,
    matches: buildGroupFixture(ids, legModeToCount(legMode)),
    standings: ids.map(blankStanding),
  }))
}

function groupDrawOrder(
  teams: Team[],
  groupCount: number,
  seeded: boolean,
  orderedTeams?: Team[]
): Team[] {
  if (orderedTeams) return orderedTeams
  if (!seeded) return shuffle(teams)
  // One pot per group place: the strongest teams first, shuffled within a pot.
  const sorted = [...teams].sort((a, b) => resolvePower(b) - resolvePower(a))
  const order: Team[] = []
  for (let i = 0; i < sorted.length; i += groupCount) {
    order.push(...shuffle(sorted.slice(i, i + groupCount)))
  }
  return order
}

// ─── Multi-tier League ───────────────────────────────────────────
export function createMultiTierLeague(
  name: string,
  tierDefs: Array<{ name: string; teams: Team[] }>,
  season = 1,
  legMode: LegMode = "single",
  promotionCount = 1,
  promotionPlayoffSize = 0
): Tournament {
  const tiers: LeagueTier[] = tierDefs.map(({ name: tierName, teams }) => {
    const teamIds = teams.map((t) => t.id)
    const matchdays = buildLeagueMatchdays(teamIds, legModeToCount(legMode))
    const standings = teamIds.map(blankStanding)
    return { name: tierName, teamIds, league: { matchdays, standings, legMode } }
  })
  return {
    id: uid(),
    name,
    season,
    format: "league",
    teamIds: tiers.flatMap((tier) => tier.teamIds),
    tiers,
    promotionCount,
    ...(promotionPlayoffSize > 0 ? { promotionPlayoffSize } : {}),
    rounds: [],
    winnerId: null,
    createdAt: Date.now(),
  }
}

// ─── Single-tier League ──────────────────────────────────────────
export function createLeague(
  name: string,
  teams: Team[],
  season = 1,
  legMode: LegMode = "single"
): Tournament {
  const teamIds = teams.map((t) => t.id)
  const matchdays = buildLeagueMatchdays(teamIds, legModeToCount(legMode))
  const standings = teamIds.map(blankStanding)
  return {
    id: uid(),
    name,
    season,
    format: "league",
    teamIds,
    league: { matchdays, standings, legMode },
    rounds: [],
    winnerId: null,
    createdAt: Date.now(),
  }
}
