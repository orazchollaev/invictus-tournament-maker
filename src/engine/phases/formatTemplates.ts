// engine/phases/formatTemplates.ts
//
// Format templates: a tournament's shape without its teams. Each one is a
// custom-format phase graph (groups, Swiss table, play-off, knockout and the
// edges between them) that fits any set of the right size, so the World Cup
// or the Champions League can be replayed with whatever teams the user has.
import type {
  LegMode,
  PhaseEdge,
  PhaseEdgeCarries,
  TournamentPhase,
} from "@/modules/tournament/types"
import { createPhase, createPhaseEdge } from "./phaseFactory"
import { DEFAULT_TIEBREAKER } from "@/engine/core/tiebreak"
import { randomSeed } from "@/engine/core/utils"

/** A tournament shape with no teams in it. */
export interface PortableFormat {
  teamCount: number
  phases: TournamentPhase[]
  phaseEdges: PhaseEdge[]
}

/** Phase names, in the user's language: phases keep the label they are given. */
export interface TemplatePhaseNames {
  groups: string
  league: string
  playoff: string
  knockout: string
}

export interface FormatTemplate {
  /** Also the i18n key under `templates.items`. */
  id: string
  teamCount: number
  build: (names: TemplatePhaseNames) => PortableFormat
}

const SCORING = { tiebreaker: DEFAULT_TIEBREAKER, winPoints: 3, drawPoints: 1, lossPoints: 0 }
const COLUMN = 240

function groups(
  name: string,
  groupCount: number,
  qualifiers: number,
  wildcards = 0,
  legMode: LegMode = "single"
) {
  return createPhase("group", {
    name,
    pos: { x: 0, y: 0 },
    config: {
      kind: "group",
      group: {
        groupCount,
        qualifiersPerGroup: qualifiers,
        wildcardCount: wildcards,
        legMode,
        seedMode: "seeded",
        ...SCORING,
        tiebreaker: [...SCORING.tiebreaker],
      },
    },
  })
}

function knockout(
  name: string,
  col: number,
  opts: { thirdPlace?: boolean; legMode?: LegMode } = {}
) {
  const legMode = opts.legMode ?? "single"
  return createPhase("knockout", {
    name,
    isFinal: true,
    pos: { x: col * COLUMN, y: 0 },
    config: {
      kind: "knockout",
      knockout: {
        seedMode: "seeded",
        hasThirdPlace: !!opts.thirdPlace,
        knockoutLegMode: legMode,
        roundLegModes: {},
        finalLegMode: "single",
        thirdPlaceLegMode: "single",
      },
    },
  })
}

function edge(
  from: TournamentPhase,
  to: TournamentPhase,
  fromRank: number,
  toRank: number,
  carries?: PhaseEdgeCarries
) {
  const e = createPhaseEdge(from.id, to.id, fromRank, toRank)
  if (carries) e.carries = carries
  return e
}

/** Groups of four feeding a knockout: the World Cup, the Euro, the Copa América. */
function groupsToKnockout(
  groupCount: number,
  qualifiers: number,
  wildcards: number,
  opts: { thirdPlace?: boolean; legMode?: LegMode } = {}
) {
  return (names: TemplatePhaseNames): PortableFormat => {
    const g = groups(names.groups, groupCount, qualifiers, wildcards, opts.legMode)
    const ko = knockout(names.knockout, 1, opts)
    const through = groupCount * qualifiers + wildcards
    return { teamCount: groupCount * 4, phases: [g, ko], phaseEdges: [edge(g, ko, 1, through)] }
  }
}

/** The 2024 Champions League: a 36-team Swiss league, a play-off for 9th-24th, then the knockout. */
function swissLeaguePhase(names: TemplatePhaseNames): PortableFormat {
  const league = createPhase("swiss", {
    name: names.league,
    pos: { x: 0, y: 0 },
    config: {
      kind: "swiss",
      swiss: {
        opponentCount: 8,
        potCount: 4,
        legMode: "single",
        balanceHomeAway: true,
        seed: randomSeed(),
        ...SCORING,
        tiebreaker: [...SCORING.tiebreaker],
      },
    },
  })
  const playoff = createPhase("playoff", {
    name: names.playoff,
    pos: { x: COLUMN, y: 120 },
    config: { kind: "playoff", playoff: { roundCount: 1, seedMode: "seeded", legMode: "double" } },
  })
  const ko = knockout(names.knockout, 2, { legMode: "double" })
  return {
    teamCount: 36,
    phases: [league, playoff, ko],
    phaseEdges: [
      edge(league, ko, 1, 8),
      edge(league, playoff, 9, 24),
      edge(playoff, ko, 1, 8, "winners"),
    ],
  }
}

export const FORMAT_TEMPLATES: FormatTemplate[] = [
  { id: "wc1930", teamCount: 16, build: groupsToKnockout(4, 1, 0) },
  { id: "wc1998", teamCount: 32, build: groupsToKnockout(8, 2, 0, { thirdPlace: true }) },
  { id: "wc2026", teamCount: 48, build: groupsToKnockout(12, 2, 8, { thirdPlace: true }) },
  { id: "wc2030", teamCount: 64, build: groupsToKnockout(16, 2, 0, { thirdPlace: true }) },
  { id: "euro", teamCount: 24, build: groupsToKnockout(6, 2, 4) },
  { id: "copa", teamCount: 16, build: groupsToKnockout(4, 2, 0, { thirdPlace: true }) },
  { id: "ucl", teamCount: 36, build: swissLeaguePhase },
  { id: "uclClassic", teamCount: 32, build: groupsToKnockout(8, 2, 0, { legMode: "double" }) },
]
