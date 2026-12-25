// engine/phases/graph.ts
//
// The custom format: a directed graph of phases the user wires up themselves.
// Everything here is pure in the sense the rest of the engine is — no Vue, no
// store, no DOM. A phase's fixture is built by the same builders every fixed
// format uses, and its container is the same shape, so nothing downstream
// (match iteration, manager mode, stats, history) has to know a phase exists.
//
// Two rules shape the whole design:
//
//   1. Exactly one phase has no incoming edge. The tournament's own field
//      enters there, which is what makes the rest of the graph resolvable.
//      A later phase may also take a fixed number of *direct entrants* —
//      teams that join there without qualifying — but how many is part of the
//      graph, so every size is still known before a ball is kicked.
//   2. What advances is a *rank range* on the edge, not a count on the phase.
//      One table can therefore split two ways -- 1-2 into the cup, 3-4 into a
//      secondary bracket -- and a group phase needs no separate wildcard rule.
import type {
  PhaseKind,
  TournamentPhase,
  PhaseSeedMode,
  PhaseEdge,
  Tournament,
} from "@/modules/tournament/types"
import { SWISS_MIN_TEAMS } from "@/engine/formats/swissPairing"
import { DOUBLE_ELIM_MIN_TEAMS } from "@/engine/formats/doubleElim"

/** The fewest teams each kind of phase can be run with. */
export const PHASE_MIN_TEAMS: Record<PhaseKind, number> = {
  group: 4,
  league: 2,
  swiss: SWISS_MIN_TEAMS,
  knockout: 2,
  playoff: 2,
}

/** How a phase arranges its field, for the kinds that have a choice. */
export function phaseSeedMode(phase: TournamentPhase): PhaseSeedMode | undefined {
  const cfg = phase.config
  if (cfg.kind === "group") return cfg.group.seedMode
  if (cfg.kind === "knockout") return cfg.knockout.seedMode
  if (cfg.kind === "playoff") return cfg.playoff.seedMode
  return undefined
}

/**
 * Whether a phase's rounds are actually laid out as a double elimination.
 *
 * The setting alone does not say so: a field too small for a losers bracket is
 * drawn as a plain knockout, and reading those rounds with the double-elimination
 * layout finds no final in them, so the phase would end without a champion.
 */
export function isDoubleElimPhase(phase: TournamentPhase): boolean {
  return (
    phase.config.kind === "knockout" &&
    !!phase.config.knockout.doubleElim &&
    phase.teamIds.length >= DOUBLE_ELIM_MIN_TEAMS
  )
}

/** How many teams join a phase directly, as the graph says. */
export function phaseEntrantCount(phase: TournamentPhase): number {
  return Math.max(0, Math.floor(phase.entrants?.count ?? 0))
}

/** How many elimination rounds a play-off phase plays. Zero for any other kind. */
export function playoffRoundCount(phase: TournamentPhase): number {
  if (phase.config.kind !== "playoff") return 0
  return Math.max(1, Math.floor(phase.config.playoff.roundCount || 1))
}

/**
 * How many of a play-off's field survive it. They head its standing, so an
 * edge naming places 1 to this number carries exactly the winners.
 */
export function playoffWinnerCount(phase: TournamentPhase, intake: number): number {
  if (phase.config.kind !== "playoff") return intake
  return Math.floor(intake / 2 ** playoffRoundCount(phase))
}

// ─── Graph shape ─────────────────────────────────────────────────

export function incomingEdges(edges: PhaseEdge[], phaseId: string): PhaseEdge[] {
  return edges.filter((e) => e.toPhaseId === phaseId)
}

export function outgoingEdges(edges: PhaseEdge[], phaseId: string): PhaseEdge[] {
  return edges.filter((e) => e.fromPhaseId === phaseId)
}

/** Phases nothing feeds — where the tournament's own teams enter. */
export function entryPhases(phases: TournamentPhase[], edges: PhaseEdge[]): TournamentPhase[] {
  return phases.filter((p) => incomingEdges(edges, p.id).length === 0)
}

/** Phases that feed nothing — where the tournament ends. */
export function terminalPhases(phases: TournamentPhase[], edges: PhaseEdge[]): TournamentPhase[] {
  return phases.filter((p) => outgoingEdges(edges, p.id).length === 0)
}

export function findPhase(t: Tournament, phaseId: string): TournamentPhase | undefined {
  return t.phases?.find((p) => p.id === phaseId)
}

/**
 * Phases in dependency order, or null when the graph has a cycle. Kahn's
 * algorithm, keeping the author's own phase order among the ready set so the
 * result is stable and reads the way the canvas was built.
 */
export function topoOrder(phases: TournamentPhase[], edges: PhaseEdge[]): TournamentPhase[] | null {
  const known = new Set(phases.map((p) => p.id))
  const live = edges.filter((e) => known.has(e.fromPhaseId) && known.has(e.toPhaseId))
  const pending = new Map(phases.map((p) => [p.id, incomingEdges(live, p.id).length]))
  const out: TournamentPhase[] = []
  const remaining = [...phases]

  while (remaining.length) {
    const idx = remaining.findIndex((p) => (pending.get(p.id) ?? 0) === 0)
    if (idx === -1) return null // every phase left still waits on another: a cycle
    const [phase] = remaining.splice(idx, 1)
    out.push(phase)
    for (const e of outgoingEdges(live, phase.id)) {
      pending.set(e.toPhaseId, (pending.get(e.toPhaseId) ?? 1) - 1)
    }
  }
  return out
}

/** How many teams a rank range covers. */
export function edgeSize(edge: PhaseEdge): number {
  return Math.max(0, edge.toRank - edge.fromRank + 1)
}

/**
 * How many teams a group phase sends on: its automatic spots plus its
 * wildcards, both clamped to what the field can actually supply.
 *
 * This is why a group phase's edge has no range of its own — the count is a
 * property of the phase, exactly as it is in the fixed group format.
 */
export function groupOutputCount(phase: TournamentPhase, intake: number): number {
  if (phase.config.kind !== "group") return intake
  const cfg = phase.config.group
  // Defaulted rather than trusted: a record written by an older build has no
  // qualifier fields at all, and one arithmetic NaN here would spread into
  // every size the graph is checked against.
  const groupCount = Math.max(1, Math.min(cfg.groupCount || 2, Math.floor(intake / 2) || 1))
  const smallestGroup = Math.floor(intake / groupCount)
  const perGroup = Math.max(1, Math.min(cfg.qualifiersPerGroup || 2, smallestGroup))
  // A wildcard needs a team left over to be the best of — with every place
  // already qualifying there is nobody to pick.
  const wildcards =
    perGroup < smallestGroup ? Math.min(Math.max(0, cfg.wildcardCount || 0), groupCount) : 0
  return Math.min(intake, groupCount * perGroup + wildcards)
}

/**
 * The finishing places an edge actually carries, measured against the source's
 * current field.
 *
 * A group phase's places come from its own config. A play-off edge marked as
 * carrying its winners or its losers follows that set wherever the field size
 * puts it — stored rank numbers would go stale the moment the play-off's
 * intake changed, and quietly start carrying eliminated sides as if they had
 * won. Every other edge is its own stored range.
 */
export function edgeRange(
  edge: PhaseEdge,
  source: TournamentPhase | undefined,
  sourceIntake: number
): { fromRank: number; toRank: number } {
  if (source?.kind === "group") {
    return { fromRank: 1, toRank: groupOutputCount(source, sourceIntake) }
  }
  if (source?.kind === "playoff" && edge.carries) {
    const winners = playoffWinnerCount(source, sourceIntake)
    return edge.carries === "winners"
      ? { fromRank: 1, toRank: winners }
      : { fromRank: winners + 1, toRank: sourceIntake }
  }
  return { fromRank: edge.fromRank, toRank: edge.toRank }
}

/**
 * Marks every play-off edge that names no set as its winners or its losers.
 *
 * The first build of the play-off stored plain place numbers, measured when
 * the edge was drawn — often before the play-off's own intake was wired, so
 * "1-12" could stand for winners that are really 1-8. Those graphs now fail
 * validation (the range mixes the two sets) and a new season of them silently
 * could not be built. An edge out of a play-off can only ever have meant one
 * of its two sets: from the top it is the winners, from further down the
 * losers. Mutates the edges; returns how many it repaired.
 */
export function inferPlayoffEdgeSets(phases: TournamentPhase[], edges: PhaseEdge[]): number {
  const playoffs = new Set(phases.filter((p) => p.kind === "playoff").map((p) => p.id))
  let repaired = 0
  for (const edge of edges) {
    if (edge.carries || !playoffs.has(edge.fromPhaseId)) continue
    edge.carries = edge.fromRank <= 1 ? "winners" : "losers"
    repaired++
  }
  return repaired
}

/** How many teams one edge carries, which the source phase's kind decides. */
export function edgeIntake(
  edge: PhaseEdge,
  source: TournamentPhase | undefined,
  sourceIntake: number
): number {
  const { fromRank, toRank } = edgeRange(edge, source, sourceIntake)
  return Math.max(0, toRank - fromRank + 1)
}

/** The highest finishing place an edge out of this phase can name. */
export function phaseOutputCount(phase: TournamentPhase, intake: number): number {
  return phase.kind === "group" ? groupOutputCount(phase, intake) : intake
}

/**
 * How many teams reach each phase, given the tournament's own field size.
 * Entry phases get the whole field; every other phase gets the sum of its
 * incoming edges plus its direct entrants. Returns null when the graph cannot
 * be ordered.
 */
export function phaseIntakeSizes(
  phases: TournamentPhase[],
  edges: PhaseEdge[],
  teamCount: number
): Map<string, number> | null {
  const order = topoOrder(phases, edges)
  if (!order) return null
  const byId = new Map(phases.map((p) => [p.id, p]))
  const sizes = new Map<string, number>()
  for (const phase of order) {
    const incoming = incomingEdges(edges, phase.id)
    if (!incoming.length) {
      sizes.set(phase.id, teamCount)
      continue
    }
    // Sources come first in topological order, so their own intake is known.
    sizes.set(
      phase.id,
      incoming.reduce((sum, e) => {
        const source = byId.get(e.fromPhaseId)
        return sum + edgeIntake(e, source, sizes.get(e.fromPhaseId) ?? 0)
      }, phaseEntrantCount(phase))
    )
  }
  return sizes
}
