// modules/tournament/services/schema/phases.ts
//
// Checking the phase graph of a stored custom tournament or saved format.
import type {
  PhaseKind,
  EntrantPlacement,
  PhaseStatus,
  PhaseConfig,
  TournamentPhase,
  PhaseEdge,
} from "@/modules/tournament/types"
import { isObject, num, str, stringArray, type Raw, arr } from "./readers"
import { normalizeTiebreaker, inferPlayoffEdgeSets } from "@/engine"
import { normalizeGroups, normalizeLeague, normalizeRounds, normalizeMatch } from "./fixtures"

const PHASE_KINDS: PhaseKind[] = ["group", "league", "swiss", "knockout", "playoff"]

const ENTRANT_PLACEMENTS: EntrantPlacement[] = ["top", "power", "bottom"]

const PHASE_STATUSES: PhaseStatus[] = ["pending", "active", "done"]

/**
 * A phase config has to match its phase's kind, because every reader
 * discriminates on it. A mismatch is unrepairable — we cannot invent a group
 * config for a knockout — so the phase goes.
 */
function normalizePhaseConfig(value: unknown, kind: PhaseKind): PhaseConfig | null {
  if (!isObject(value)) return null
  if (value.kind !== kind) return null
  const inner = value[kind]
  if (!isObject(inner)) return null

  // A group phase's counts decide who advances, so a record written before
  // those fields existed — or with one of them broken — has to come back with
  // numbers rather than with undefined arithmetic waiting to happen.
  if (kind === "group") {
    return {
      kind: "group",
      group: {
        ...inner,
        tiebreaker: normalizeTiebreaker(inner.tiebreaker),
        groupCount: Math.max(1, Math.round(num(inner.groupCount, 2))),
        qualifiersPerGroup: Math.max(1, Math.round(num(inner.qualifiersPerGroup, 2))),
        wildcardCount: Math.max(0, Math.round(num(inner.wildcardCount, 0))),
      },
    } as unknown as PhaseConfig
  }

  // The round count sizes the whole fixture; a broken one would build nothing.
  if (kind === "playoff") {
    return {
      kind: "playoff",
      playoff: {
        roundCount: Math.max(1, Math.round(num(inner.roundCount, 1))),
        seedMode: inner.seedMode === "random" ? "random" : "seeded",
        legMode: inner.legMode === "double" ? "double" : "single",
      },
    }
  }

  // Older builds saved the tiebreaker as one of two presets.
  if (kind === "league" || kind === "swiss") {
    return {
      kind,
      [kind]: { ...inner, tiebreaker: normalizeTiebreaker(inner.tiebreaker) },
    } as unknown as PhaseConfig
  }

  return value as unknown as PhaseConfig
}

function normalizeEntrants(value: unknown): TournamentPhase["entrants"] {
  if (!isObject(value)) return undefined
  const count = Math.max(0, Math.round(num(value.count, 0)))
  if (!count) return undefined
  const placement = str(value.placement) as EntrantPlacement | undefined
  return {
    count,
    placement: placement && ENTRANT_PLACEMENTS.includes(placement) ? placement : "top",
  }
}

function normalizePhase(value: unknown): TournamentPhase | null {
  if (!isObject(value)) return null
  const id = str(value.id)
  const kindRaw = str(value.kind) as PhaseKind | undefined
  if (!id || !kindRaw || !PHASE_KINDS.includes(kindRaw)) return null
  const config = normalizePhaseConfig(value.config, kindRaw)
  if (!config) return null

  const statusRaw = str(value.status) as PhaseStatus | undefined
  const pos = isObject(value.pos)
    ? { x: num(value.pos.x, 0), y: num(value.pos.y, 0) }
    : { x: 0, y: 0 }

  const phase: TournamentPhase = {
    id,
    name: str(value.name) ?? id,
    kind: kindRaw,
    isFinal: value.isFinal === true,
    pos,
    config,
    teamIds: stringArray(value.teamIds),
    status: statusRaw && PHASE_STATUSES.includes(statusRaw) ? statusRaw : "pending",
  }
  const entrants = normalizeEntrants(value.entrants)
  if (entrants) phase.entrants = entrants
  const entrantIds = stringArray(value.entrantIds)
  if (entrantIds.length) phase.entrantIds = entrantIds
  if (typeof value.promotionTier === "number" && value.promotionTier >= 1) {
    phase.promotionTier = Math.round(value.promotionTier)
  }

  const groups = normalizeGroups(value.groups)
  if (groups) phase.groups = groups
  const league = value.league === undefined ? undefined : normalizeLeague(value.league)
  if (league) phase.league = league
  if (Array.isArray(value.rounds)) {
    const rounds = normalizeRounds(value.rounds)
    if (rounds.length) phase.rounds = rounds
  }
  const thirdPlace = normalizeMatch(value.thirdPlaceMatch)
  if (thirdPlace) phase.thirdPlaceMatch = thirdPlace

  // A phase claiming to be underway with nothing to play is worse than one
  // that is simply still pending: the detail page would show an empty panel
  // with no way forward. Put it back to pending so advancing rebuilds it.
  const hasFixture = !!phase.groups || !!phase.league || !!phase.rounds
  if (!hasFixture && phase.status !== "pending") phase.status = "pending"

  return phase
}

function normalizeEdge(value: unknown): PhaseEdge | null {
  if (!isObject(value)) return null
  const id = str(value.id)
  const fromPhaseId = str(value.fromPhaseId)
  const toPhaseId = str(value.toPhaseId)
  if (!id || !fromPhaseId || !toPhaseId) return null
  const fromRank = Math.max(1, Math.round(num(value.fromRank, 1)))
  const toRank = Math.max(fromRank, Math.round(num(value.toRank, fromRank)))
  const edge: PhaseEdge = { id, fromPhaseId, toPhaseId, fromRank, toRank }
  if (value.carries === "winners" || value.carries === "losers") edge.carries = value.carries
  return edge
}

/**
 * The phase graph, with every edge that no longer has both ends dropped.
 *
 * A dangling edge is the one corruption that would otherwise survive every
 * other check and then crash on advance, because `seedPhaseFrom` reads the
 * source phase it names.
 */
export function normalizePhaseGraph(raw: Raw): {
  phases?: TournamentPhase[]
  phaseEdges?: PhaseEdge[]
} {
  if (raw.phases === undefined && raw.phaseEdges === undefined) return {}
  const phases = arr(raw.phases)
    .map(normalizePhase)
    .filter((p): p is TournamentPhase => p !== null)
  if (!phases.length) return { phases: [], phaseEdges: [] }

  const ids = new Set(phases.map((p) => p.id))
  const seenEdges = new Set<string>()
  const phaseEdges = arr(raw.phaseEdges)
    .map(normalizeEdge)
    .filter((e): e is PhaseEdge => e !== null)
    .filter((e) => ids.has(e.fromPhaseId) && ids.has(e.toPhaseId) && e.fromPhaseId !== e.toPhaseId)
    .filter((e) => {
      if (seenEdges.has(e.id)) return false
      seenEdges.add(e.id)
      return true
    })
  // Records from before play-off edges named their set carry stale place
  // numbers that would let knocked-out sides through — see inferPlayoffEdgeSets.
  inferPlayoffEdgeSets(phases, phaseEdges)

  return { phases, phaseEdges }
}
