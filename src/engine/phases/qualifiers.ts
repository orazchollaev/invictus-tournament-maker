// engine/phases/qualifiers.ts
//
// Who finished where in a phase, and who an edge sends on.
import type {
  Group,
  GroupStanding,
  Round,
  Match,
  TournamentPhase,
  PhaseEdge,
} from "@/modules/tournament/types"
import {
  type GroupScoring,
  comparableRecords,
  compareRecords,
  selectWildcards,
} from "@/engine/formats/groups"
import { getWinnerId, getLoserId } from "@/engine/formats/bracket"
import { doubleElimPlacements } from "@/engine/formats/doubleElim"
import { allLeagueDone } from "@/engine/formats/league"
import { knockoutComplete } from "@/engine/formats/knockoutOps"
import { knockoutHostOf } from "./phaseHosts"
import type { Team } from "@/modules/teams/types"
import { edgeRange } from "./graph"

/**
 * A group phase's field ranked as one list: every group winner first (best of
 * them leading), then every runner-up, and so on. This is what an outgoing
 * edge's rank range indexes into, and it is the same comparable pts → gd → gf
 * comparison selectWildcards uses (results against the extra bottom teams of
 * larger groups left out).
 */
function groupPhaseOrder(groups: Group[], scoring?: GroupScoring): string[] {
  const records = comparableRecords(groups, scoring)
  const depth = groups.reduce((max, g) => Math.max(max, g.standings.length), 0)
  const out: string[] = []
  for (let pos = 0; pos < depth; pos++) {
    const atPos = groups
      .map((g) => g.standings[pos])
      .filter((s): s is GroupStanding => !!s)
      .sort((a, b) => compareRecords(records.get(a.teamId)!, records.get(b.teamId)!))
    for (const s of atPos) out.push(s.teamId)
  }
  return out
}

/**
 * A knockout's field ranked by how far each side got: the winner, the beaten
 * finalist, then the losers of each earlier round in bracket order. A team
 * knocked out earlier never outranks one knocked out later. A played
 * third-place match decides third and fourth.
 */
function knockoutPhaseOrder(rounds: Round[], thirdPlace?: Match): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  const push = (id: string | null) => {
    if (id && !seen.has(id)) {
      seen.add(id)
      out.push(id)
    }
  }
  const final = rounds[rounds.length - 1]?.matches[0]
  if (final) {
    const winner = getWinnerId(final)
    push(winner)
    push(getLoserId(final))
  }
  if (thirdPlace && getWinnerId(thirdPlace)) {
    push(getWinnerId(thirdPlace))
    push(getLoserId(thirdPlace))
  }
  for (let r = rounds.length - 2; r >= 0; r--) {
    for (const match of rounds[r].matches) push(getLoserId(match))
  }
  return out
}

/**
 * A play-off's field ranked for what it decides: every survivor first, then
 * the sides beaten in its last round, then earlier ones. Within each band the
 * order is the seeding the phase was drawn from, so a survivor keeps its own
 * rank rather than inheriting the one of the side it beat — which is what the
 * next phase seeds from.
 */
function playoffPhaseOrder(phase: TournamentPhase): string[] {
  const rounds = phase.rounds ?? []
  const seedIdx = new Map(phase.teamIds.map((id, i) => [id, i]))
  const bySeed = (a: string, b: string) =>
    (seedIdx.get(a) ?? Number.MAX_SAFE_INTEGER) - (seedIdx.get(b) ?? Number.MAX_SAFE_INTEGER)
  const present = (id: string | null): id is string => !!id
  const last = rounds[rounds.length - 1]
  const out = (last?.matches ?? []).map(getWinnerId).filter(present).sort(bySeed)
  for (let r = rounds.length - 1; r >= 0; r--) {
    out.push(...rounds[r].matches.map(getLoserId).filter(present).sort(bySeed))
  }
  return out
}

/** A phase's field in finishing order, best first. */
export function phaseStandingIds(phase: TournamentPhase): string[] {
  if (phase.groups)
    return groupPhaseOrder(
      phase.groups,
      phase.config.kind === "group" ? phase.config.group : undefined
    )
  if (phase.league) return phase.league.standings.map((s) => s.teamId)
  if (phase.rounds && phase.kind === "playoff") return playoffPhaseOrder(phase)
  if (phase.rounds) {
    return phase.config.kind === "knockout" && phase.config.knockout.doubleElim
      ? doubleElimPlacements(phase.rounds)
      : knockoutPhaseOrder(phase.rounds, phase.thirdPlaceMatch)
  }
  return []
}

export function isPhaseComplete(phase: TournamentPhase): boolean {
  if (phase.status === "pending") return false
  if (phase.groups) return phase.groups.every((g) => g.matches.every((m) => m.result !== null))
  if (phase.league) return allLeagueDone({ teamIds: phase.teamIds, league: phase.league })
  if (phase.rounds) return knockoutComplete(knockoutHostOf(phase))
  return false
}

/**
 * Who advances out of a group phase: the top `qualifiersPerGroup` of every
 * group, then the best `wildcardCount` of the teams finishing one place below
 * them — the same rule, and the same comparison, the fixed group format uses.
 *
 * Ordered so the automatic qualifiers come before the wildcards, group winners
 * before runners-up: that is the order the next phase seeds from.
 */
export function groupQualifierIds(phase: TournamentPhase): string[] {
  if (phase.config.kind !== "group" || !phase.groups) return []
  const groups = phase.groups
  const smallestGroup = groups.reduce(
    (min, g) => Math.min(min, g.standings.length),
    Number.POSITIVE_INFINITY
  )
  const cfg = phase.config.group
  const perGroup = Math.max(1, Math.min(cfg.qualifiersPerGroup, smallestGroup))
  const records = comparableRecords(groups, cfg)

  const out: string[] = []
  for (let pos = 0; pos < perGroup; pos++) {
    const atPos = groups
      .map((g) => g.standings[pos])
      .filter((s): s is GroupStanding => !!s)
      .sort((a, b) => compareRecords(records.get(a.teamId)!, records.get(b.teamId)!))
    for (const s of atPos) out.push(s.teamId)
  }

  const wildcards = perGroup < smallestGroup ? Math.min(cfg.wildcardCount, groups.length) : 0
  if (wildcards > 0) {
    // selectWildcards wants Team objects only to hand them back; the standings
    // rows already carry everything the comparison needs, so the stand-ins are
    // enough and this stays free of the team list.
    const stubs = groups.flatMap((g) => g.standings.map((s) => ({ id: s.teamId }) as Team))
    for (const pick of selectWildcards(groups, perGroup, wildcards, stubs, cfg)) {
      if (!out.includes(pick.team.id)) out.push(pick.team.id)
    }
  }
  return out
}

/**
 * The teams an edge carries onward.
 *
 * A group phase hands over its qualifiers, decided by its own config; every
 * other kind hands over the slice of its table the edge names — for a play-off
 * marked winners or losers, measured against the field it was actually built
 * with.
 */
export function resolvePhaseQualifiers(phase: TournamentPhase, edge: PhaseEdge): string[] {
  if (phase.kind === "group") return groupQualifierIds(phase)
  const { fromRank, toRank } = edgeRange(edge, phase, phase.teamIds.length)
  return phaseStandingIds(phase).slice(Math.max(0, fromRank - 1), toRank)
}
