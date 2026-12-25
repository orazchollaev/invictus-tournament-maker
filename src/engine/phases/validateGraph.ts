// engine/phases/validateGraph.ts
//
// Everything that can be wrong with a phase graph, reported per phase so the editor can
// point at it. A graph that passes can be played from the first phase to the last.
import type { TournamentPhase, PhaseEdge } from "@/modules/tournament/types"
import {
  entryPhases,
  phaseEntrantCount,
  topoOrder,
  outgoingEdges,
  phaseIntakeSizes,
  edgeRange,
  playoffWinnerCount,
  PHASE_MIN_TEAMS,
  playoffRoundCount,
} from "./graph"
import { validateSwissConfig } from "@/engine/formats/swissPairing"

// ─── Validation ──────────────────────────────────────────────────

export interface PhaseGraphError {
  /** i18n key suffix under tournament.phases.errors — never a message. */
  code: string
  phaseId?: string
  edgeId?: string
  /** Interpolation values for the message, when it needs any. */
  params?: Record<string, number | string>
}

/**
 * Every reason a graph cannot be turned into a tournament, as i18n keys —
 * the same shape validateSwissConfig returns, for the same reason: the engine
 * decides what is wrong, the UI decides how to say it.
 */
export function validatePhaseGraph(
  phases: TournamentPhase[],
  edges: PhaseEdge[],
  teamCount: number
): PhaseGraphError[] {
  const errors: PhaseGraphError[] = []
  if (!phases.length) return [{ code: "noPhases" }]

  // Structural edge faults first, and unconditionally. They are what *causes*
  // the entry and cycle checks below to misreport — a self edge reads as a
  // cycle, an edge into nothing reads as a missing entry — so reporting them
  // only after those checks have passed would never report them at all.
  const byId = new Map(phases.map((p) => [p.id, p]))
  for (const edge of edges) {
    if (edge.fromPhaseId === edge.toPhaseId) {
      errors.push({ code: "selfEdge", edgeId: edge.id })
    } else if (!byId.has(edge.fromPhaseId) || !byId.has(edge.toPhaseId)) {
      errors.push({ code: "danglingEdge", edgeId: edge.id })
    }
  }

  const entries = entryPhases(phases, edges)
  if (entries.length === 0) errors.push({ code: "noEntry" })
  if (entries.length > 1) {
    for (const p of entries) errors.push({ code: "multipleEntry", phaseId: p.id })
  }
  // The entry phase *is* the tournament's field: a team joining it directly is
  // simply a team picked for the tournament, so there is nothing to configure.
  if (entries.length === 1 && phaseEntrantCount(entries[0]) > 0) {
    errors.push({ code: "entryHasEntrants", phaseId: entries[0].id })
  }

  if (!topoOrder(phases, edges)) {
    errors.push({ code: "cycle" })
    // Nothing below can be computed without an order.
    return errors
  }

  for (const phase of phases) {
    if (!phase.name.trim()) errors.push({ code: "unnamed", phaseId: phase.id })
    // A knockout ranks its field, but its losers are out — it is where a
    // branch of the graph ends, by design.
    if (phase.kind === "knockout" && outgoingEdges(edges, phase.id).length > 0) {
      errors.push({ code: "knockoutHasOutput", phaseId: phase.id })
    }
    // A play-off is the opposite: it crowns nobody, so its survivors have to go
    // somewhere — and it can never be the phase that decides the tournament.
    if (phase.kind === "playoff") {
      if (phase.isFinal) errors.push({ code: "playoffIsFinal", phaseId: phase.id })
      else if (outgoingEdges(edges, phase.id).length === 0) {
        errors.push({ code: "playoffNoOutput", phaseId: phase.id })
      }
    }
  }

  const finals = phases.filter((p) => p.isFinal)
  if (finals.length === 0) errors.push({ code: "noFinal" })
  if (finals.length > 1) {
    for (const p of finals) errors.push({ code: "multipleFinal", phaseId: p.id })
  }
  for (const p of finals) {
    if (outgoingEdges(edges, p.id).length > 0) {
      errors.push({ code: "finalNotTerminal", phaseId: p.id })
    }
  }

  const sizes = phaseIntakeSizes(phases, edges, teamCount) ?? new Map<string, number>()

  for (const edge of edges) {
    const from = byId.get(edge.fromPhaseId)
    // Already reported above; nothing here can be said about it.
    if (!from || !byId.has(edge.toPhaseId) || edge.fromPhaseId === edge.toPhaseId) continue
    // A group phase's edge has no range — its config decides who advances.
    if (from.kind === "group") continue
    const available = sizes.get(from.id) ?? 0
    const range = edgeRange(edge, from, available)
    if (range.fromRank < 1 || range.toRank < range.fromRank || range.toRank > available) {
      errors.push({
        code: "edgeRankRange",
        edgeId: edge.id,
        params: { from: range.fromRank, to: range.toRank, available },
      })
    } else if (from.kind === "playoff" && !edge.carries) {
      // A hand-typed range out of a play-off must not straddle the line
      // between those who won through and those who were knocked out.
      const winners = playoffWinnerCount(from, available)
      if (range.fromRank <= winners && range.toRank > winners) {
        errors.push({ code: "playoffMixedRange", edgeId: edge.id, params: { winners } })
      }
    }
  }

  for (const phase of phases) {
    const out = outgoingEdges(edges, phase.id)
    // A group phase sends its qualifiers on as one set, so splitting them two
    // ways has nothing to divide by: the count is a property of the phase, not
    // of the connection. Split a table phase instead.
    if (phase.kind === "group" && out.length > 1) {
      for (const e of out.slice(1)) {
        errors.push({ code: "groupSingleOutput", phaseId: phase.id, edgeId: e.id })
      }
      continue
    }
    // Two edges out of the same table must not claim the same finishing place.
    const intake = sizes.get(phase.id) ?? 0
    const ranges = out.map((e) => edgeRange(e, phase, intake))
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const a = ranges[i]
        const b = ranges[j]
        if (a.fromRank <= b.toRank && b.fromRank <= a.toRank) {
          errors.push({ code: "rangeOverlap", phaseId: phase.id, edgeId: out[j].id })
        }
      }
    }
  }

  for (const phase of phases) {
    const intake = sizes.get(phase.id) ?? 0
    const min = PHASE_MIN_TEAMS[phase.kind]
    if (intake < min) {
      errors.push({ code: "phaseTooSmall", phaseId: phase.id, params: { intake, min } })
      continue
    }
    if (phase.config.kind === "group") {
      const cfg = phase.config.group
      const groupCount = cfg.groupCount
      if (groupCount < 1) {
        errors.push({ code: "groupCount", phaseId: phase.id })
      } else if (Math.floor(intake / groupCount) < 2) {
        errors.push({
          code: "groupsTooSmall",
          phaseId: phase.id,
          params: { intake, groupCount },
        })
      } else if (
        cfg.qualifiersPerGroup < 1 ||
        cfg.qualifiersPerGroup > Math.floor(intake / groupCount)
      ) {
        errors.push({
          code: "groupQualifiers",
          phaseId: phase.id,
          params: { qualifiers: cfg.qualifiersPerGroup, max: Math.floor(intake / groupCount) },
        })
      } else if (cfg.wildcardCount < 0 || cfg.wildcardCount > groupCount) {
        errors.push({
          code: "groupWildcards",
          phaseId: phase.id,
          params: { wildcards: cfg.wildcardCount, max: groupCount },
        })
      }
    }
    if (phase.config.kind === "playoff") {
      // Every round halves the field, so it has to divide cleanly: a play-off
      // has no byes — a team given a free pass would not have played its way on.
      const divisor = 2 ** playoffRoundCount(phase)
      if (intake % divisor !== 0 || intake < divisor) {
        errors.push({ code: "playoffSize", phaseId: phase.id, params: { intake, divisor } })
      }
    }
    if (phase.config.kind === "swiss") {
      const opponents = phase.config.swiss.opponentCount
      if (opponents < 1 || opponents > intake - 1) {
        errors.push({
          code: "swissOpponents",
          phaseId: phase.id,
          params: { opponents, max: Math.max(1, intake - 1) },
        })
      } else {
        // The draw falls back to fewer opponents or a single pot when the numbers
        // do not fit, so they are refused here rather than quietly changed there.
        for (const code of validateSwissConfig(intake, opponents, phase.config.swiss.potCount)) {
          errors.push({ code: `swiss.${code}`, phaseId: phase.id })
        }
      }
    }
    if (phase.config.kind !== phase.kind) {
      errors.push({ code: "configMismatch", phaseId: phase.id })
    }
  }

  return errors
}

export function isPhaseGraphValid(
  phases: TournamentPhase[],
  edges: PhaseEdge[],
  teamCount: number
): boolean {
  return validatePhaseGraph(phases, edges, teamCount).length === 0
}
