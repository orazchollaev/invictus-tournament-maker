// engine/phases/advance.ts
//
// Moving a custom tournament along its graph: who enters which phase, when it may start,
// and when the whole thing is over.
import type { TournamentPhase, Tournament, PhaseEdge } from "@/modules/tournament/types"
import { recalcPhase } from "./phaseHosts"
import { incomingEdges, outgoingEdges, edgeRange, findPhase, phaseEntrantCount } from "./graph"
import { isPhaseComplete, resolvePhaseQualifiers, phaseStandingIds } from "./qualifiers"
import type { Team } from "@/modules/teams/types"
import { resolvePower } from "@/engine/core/power"
import { buildPhase } from "./buildPhase"

/**
 * Clears a phase's results while keeping the fixture it was drawn into.
 *
 * What "reset results" means everywhere else in the app: the draw stands, the
 * scores go. Rebuilding the phase instead would hand the user a different group
 * stage than the one they were looking at.
 */
export function clearPhaseResults(phase: TournamentPhase) {
  for (const group of phase.groups ?? []) {
    for (const match of group.matches) match.result = null
  }
  for (const md of phase.league?.matchdays ?? []) {
    for (const match of md.matches) match.result = null
  }
  // A knockout's later rounds are filled in by propagation, so clearing a result
  // is not enough — the teams that got there have to go too, except in round one
  // where they were drawn rather than earned.
  phase.rounds?.forEach((round, ri) => {
    for (const match of round.matches) {
      match.result = null
      if (match.leg2Result !== undefined) match.leg2Result = null
      if (ri > 0) {
        match.homeId = null
        match.awayId = null
      }
    }
  })
  if (phase.thirdPlaceMatch) {
    phase.thirdPlaceMatch.homeId = null
    phase.thirdPlaceMatch.awayId = null
    phase.thirdPlaceMatch.result = null
    if (phase.thirdPlaceMatch.leg2Result !== undefined) phase.thirdPlaceMatch.leg2Result = null
  }
  // Byes are not results the user entered, so they come straight back.
  phase.rounds?.[0]?.matches.forEach((match) => {
    if (match.homeId && !match.awayId) match.result = { home: 1, away: 0 }
    if (!match.homeId && match.awayId) match.result = { home: 0, away: 1 }
  })
  recalcPhase(phase)
  phase.status = "active"
}

/**
 * Empties a phase back to waiting for its sources.
 *
 * With the tournament passed in, a started phase's direct entrants leave the
 * tournament's field as well — they were only in it because the phase began.
 * The pick itself stays on the phase, as the picker's suggestion next time.
 */
export function resetPhase(phase: TournamentPhase, t?: Tournament) {
  if (t && phase.status !== "pending" && phase.entrantIds?.length) {
    const leaving = new Set(phase.entrantIds)
    t.teamIds = t.teamIds.filter((id) => !leaving.has(id))
  }
  phase.teamIds = []
  phase.groups = undefined
  phase.league = undefined
  phase.rounds = undefined
  phase.thirdPlaceMatch = undefined
  phase.status = "pending"
}

// ─── Results a later phase was drawn from ────────────────────────

/** Every phase fed by this one, directly or through others, that has started. */
export function startedDownstream(t: Tournament, phaseId: string): TournamentPhase[] {
  const phases = t.phases ?? []
  const edges = t.phaseEdges ?? []
  const reached = new Set<string>()
  const queue = [phaseId]
  while (queue.length) {
    for (const edge of outgoingEdges(edges, queue.pop()!)) {
      if (reached.has(edge.toPhaseId)) continue
      reached.add(edge.toPhaseId)
      queue.push(edge.toPhaseId)
    }
  }
  reached.delete(phaseId)
  return phases.filter((p) => reached.has(p.id) && p.status !== "pending")
}

/**
 * True once another phase has been drawn from this one's results. From then on
 * they cannot change on their own: the next phase would keep teams that no
 * longer qualified. `reopenPhase` is the way back in.
 */
export function isPhaseLocked(t: Tournament, phaseId: string): boolean {
  return outgoingEdges(t.phaseEdges ?? [], phaseId).some((edge) => {
    const target = findPhase(t, edge.toPhaseId)
    return !!target && target.status !== "pending"
  })
}

/** Undoes every phase drawn from this one, so its results can be edited again. */
export function reopenPhase(t: Tournament, phaseId: string): boolean {
  const later = startedDownstream(t, phaseId)
  if (!later.length) return false
  for (const phase of later) resetPhase(phase, t)
  refreshPhaseStatuses(t)
  t.winnerId = customWinnerId(t)
  return true
}

// ─── Progressing the graph ───────────────────────────────────────

/** True when every source of `phaseId` has finished and it has not started. */
export function canAdvanceTo(t: Tournament, phaseId: string): boolean {
  const phases = t.phases ?? []
  const edges = t.phaseEdges ?? []
  const phase = phases.find((p) => p.id === phaseId)
  if (!phase || phase.status !== "pending") return false
  const incoming = incomingEdges(edges, phaseId)
  if (!incoming.length) return false
  return incoming.every((e) => {
    const src = phases.find((p) => p.id === e.fromPhaseId)
    return !!src && isPhaseComplete(src)
  })
}

/**
 * Where a phase's teams go next, in finishing order.
 *
 * The standings table draws these as colour bands so a table that splits two
 * ways shows which places go where, rather than only which places are good.
 */
export function phaseDestinations(
  t: Tournament,
  phaseId: string
): { edge: PhaseEdge; target: TournamentPhase; fromRank: number; toRank: number }[] {
  const phases = t.phases ?? []
  const phase = phases.find((p) => p.id === phaseId)
  if (!phase) return []
  const intake = phase.teamIds.length
  return outgoingEdges(t.phaseEdges ?? [], phaseId)
    .flatMap((edge) => {
      const target = phases.find((p) => p.id === edge.toPhaseId)
      if (!target) return []
      // A group phase has no range of its own: its qualifiers are the top
      // places of the combined ranking, so the band covers exactly them.
      const { fromRank, toRank } = edgeRange(edge, phase, intake)
      // A phase that has not been seeded yet has no field to measure, which
      // would give a group source an empty band rather than a wrong one.
      if (toRank < fromRank) return []
      return [{ edge, target, fromRank, toRank }]
    })
    .sort((a, b) => a.fromRank - b.fromRank)
}

/**
 * Every phase that is ready to be started right now. The detail header turns
 * these into its Advance button, one per phase, so a graph that branches two
 * ways offers both.
 */
export function advancablePhases(t: Tournament): TournamentPhase[] {
  return (t.phases ?? []).filter((p) => canAdvanceTo(t, p.id))
}

/**
 * Starts a phase from whatever its sources produced. Sources are read in the
 * author's own edge order, so a knockout fed 1-2 from a group and 1-2 from a
 * league seeds them in that order rather than some internal one.
 */
/**
 * The teams waiting to enter a phase, in the order its sources produced them.
 *
 * Needed before the phase is seeded as well as during it: the draw ceremony has
 * to know who is in the pots, and that is this list.
 */
export function incomingQualifierIds(t: Tournament, phaseId: string): string[] {
  const ids: string[] = []
  for (const edge of incomingEdges(t.phaseEdges ?? [], phaseId)) {
    const src = findPhase(t, edge.fromPhaseId)
    if (!src) continue
    for (const id of resolvePhaseQualifiers(src, edge)) {
      if (!ids.includes(id)) ids.push(id)
    }
  }
  return ids
}

// ─── Direct entrants ─────────────────────────────────────────────

/**
 * The tournament's own field: the teams that start in the entry phase.
 *
 * `t.teamIds` also holds every direct entrant of a phase that has started —
 * they are participants, and stats, history and the participants table all
 * read that list — so the field is that list minus them.
 */
export function entryFieldIds(t: Tournament): string[] {
  const joined = new Set(
    (t.phases ?? []).flatMap((p) => (p.status === "pending" ? [] : (p.entrantIds ?? [])))
  )
  return t.teamIds.filter((id) => !joined.has(id))
}

/**
 * True when a phase's direct-entrant places are filled with teams that can
 * still take them: the right number, no repeats, none already playing.
 */
export function phaseEntrantsReady(t: Tournament, phase: TournamentPhase): boolean {
  const count = phaseEntrantCount(phase)
  if (!count) return true
  const ids = phase.entrantIds ?? []
  if (ids.length !== count || new Set(ids).size !== count) return false
  const inside = new Set(t.teamIds)
  return ids.every((id) => !inside.has(id))
}

/** Records who joins a pending phase directly. False when the pick does not fit. */
export function setPhaseEntrants(t: Tournament, phaseId: string, ids: string[]): boolean {
  const phase = findPhase(t, phaseId)
  if (!phase || phase.status !== "pending") return false
  const unique = [...new Set(ids)]
  const inside = new Set(t.teamIds)
  if (unique.length !== phaseEntrantCount(phase) || unique.some((id) => inside.has(id))) {
    return false
  }
  phase.entrantIds = unique
  return true
}

/**
 * Merges a phase's direct entrants into the qualifiers, where its placement
 * says. Entrants come in no finishing order of their own, so among themselves
 * they are ranked by strength.
 */
function placeEntrants(qualifiers: string[], phase: TournamentPhase, teams: Team[]): string[] {
  const entrants = (phase.entrantIds ?? []).filter((id) => !qualifiers.includes(id))
  if (!entrants.length || !phaseEntrantCount(phase)) return qualifiers
  const power = new Map(teams.map((tm) => [tm.id, resolvePower(tm)]))
  const byPower = (a: string, b: string) => (power.get(b) ?? 0) - (power.get(a) ?? 0)
  const ranked = [...entrants].sort(byPower)
  const placement = phase.entrants?.placement ?? "top"
  if (placement === "bottom") return [...qualifiers, ...ranked]
  if (placement === "power") return [...qualifiers, ...ranked].sort(byPower)
  return [...ranked, ...qualifiers]
}

/**
 * Everyone a phase will be drawn from, in seeding order: the qualifiers its
 * sources produced, with its direct entrants placed among them. What the draw
 * ceremony puts in the pots, and what the phase is built from.
 */
export function phaseFieldIds(t: Tournament, phaseId: string, teams: Team[]): string[] {
  const phase = findPhase(t, phaseId)
  const qualifiers = incomingQualifierIds(t, phaseId)
  return phase ? placeEntrants(qualifiers, phase, teams) : qualifiers
}

/** A phase that is ready to start except that its direct entrants are not picked yet. */
export function phaseAwaitsEntrants(t: Tournament, phaseId: string): boolean {
  const phase = findPhase(t, phaseId)
  return !!phase && canAdvanceTo(t, phaseId) && !phaseEntrantsReady(t, phase)
}

export function seedPhaseFrom(
  t: Tournament,
  phaseId: string,
  teams: Team[],
  orderedIds?: string[]
): boolean {
  if (!canAdvanceTo(t, phaseId)) return false
  const phase = findPhase(t, phaseId)
  if (!phase) return false
  // A phase with direct-entrant places starts only once they are filled, and
  // only with teams that still exist.
  if (!phaseEntrantsReady(t, phase)) return false
  const known = new Set(teams.map((tm) => tm.id))
  if (phaseEntrantCount(phase) && phase.entrantIds?.some((id) => !known.has(id))) return false
  const edges = incomingEdges(t.phaseEdges ?? [], phaseId)
  const ids = phaseFieldIds(t, phaseId, teams)
  if (!ids.length) return false
  buildPhase(phase, ids, teams, orderedIds)
  if (phaseEntrantCount(phase)) {
    for (const id of phase.entrantIds ?? []) if (!t.teamIds.includes(id)) t.teamIds.push(id)
  }
  for (const edge of edges) {
    const src = findPhase(t, edge.fromPhaseId)
    if (src && isPhaseComplete(src)) src.status = "done"
  }
  return true
}

/** Marks finished phases done — called after any result is written. */
export function refreshPhaseStatuses(t: Tournament) {
  for (const phase of t.phases ?? []) {
    if (phase.status === "active" && isPhaseComplete(phase)) phase.status = "done"
    else if (phase.status === "done" && !isPhaseComplete(phase)) phase.status = "active"
  }
}

/** The phase the user marked as deciding the tournament. */
export function finalPhase(t: Tournament): TournamentPhase | undefined {
  return (t.phases ?? []).find((p) => p.isFinal)
}

/**
 * The tournament's winner: the top of the marked final phase's own standing,
 * once that phase is finished. Null before then.
 */
export function customWinnerId(t: Tournament): string | null {
  const phase = finalPhase(t)
  if (!phase || !isPhaseComplete(phase)) return null
  return phaseStandingIds(phase)[0] ?? null
}

/** Every phase has finished and the final one has crowned someone. */
export function isCustomFinished(t: Tournament): boolean {
  const phases = t.phases ?? []
  if (!phases.length) return false
  return !!t.winnerId && phases.every(isPhaseComplete)
}

/** Which phase a match belongs to, by match id. */
export function phaseOfMatch(t: Tournament, matchId: string): TournamentPhase | undefined {
  for (const phase of t.phases ?? []) {
    const inGroups = phase.groups?.some((g) => g.matches.some((m) => m.id === matchId))
    if (inGroups) return phase
    const inLeague = phase.league?.matchdays.some((md) => md.matches.some((m) => m.id === matchId))
    if (inLeague) return phase
    const inRounds = phase.rounds?.some((r) => r.matches.some((m) => m.id === matchId))
    if (inRounds) return phase
    if (phase.thirdPlaceMatch?.id === matchId) return phase
  }
  return undefined
}
