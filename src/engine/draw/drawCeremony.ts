// engine/draw/drawCeremony.ts
//
// Pure helpers for the Draw Ceremony (kura çekimi). They build the editable
// "pots" and turn (possibly user-edited) pots into a single deterministic draw
// plan: an ordered reveal `sequence` plus the `orderedIds` permutation that is
// fed straight into the existing manual-placement engine paths
// (createTournament / seedBracketFromGroups). Computing one permutation up front
// guarantees the animation and the persisted result are always identical and
// that no team can be drawn twice.

import type { Team } from "@/modules/teams/types"
import type { SwissConfig, Tournament } from "@/modules/tournament/types"
import { groupName, makeRng, shuffleWith } from "@/engine/core/utils"
import { selectWildcards } from "@/engine/formats/groups"
import { crossPlayoffOrder } from "@/engine/formats/tournament"
import { resolvePower } from "@/engine/core/power"
import { buildSwissPairings, buildSwissPots } from "@/engine/formats/swissPairing"
import { drawGroupsWithRules, pairApart, type DrawRules } from "./drawRules"

export type DrawMode = "random" | "seeded"
export type CeremonyKind = "bracket" | "group" | "playoff" | "swiss"

export interface Pot {
  label: string
  teamIds: string[]
}

export interface DrawStep {
  teamId: string
  potIdx: number
  targetLabel: string
  /** Swiss only: the opponents revealed alongside the drawn team. */
  opponentIds?: string[]
}

export interface DrawPlan {
  sequence: DrawStep[]
  orderedIds: string[]
  /** The draw rules could not all be met, so this draw was made without them. */
  rulesIgnored?: boolean
}

export interface CeremonyContext {
  kind: CeremonyKind
  teams: Team[] // participants (creation/new-season); flat qualified teams for playoff
  drawMode: DrawMode
  groupCount?: number // group kind only
  swiss?: SwissConfig // swiss kind only
  /** Category caps for a group draw; keeping a category apart in a bracket draw. */
  drawRules?: DrawRules
}

// ─── Pot building ────────────────────────────────────────────────

// Initial pots for creation / new-season (bracket & group kinds).
export function buildPots(ctx: CeremonyContext): Pot[] {
  const { kind, teams, drawMode } = ctx

  // Swiss pots are the draw's own constraint (each team takes a fixed quota per
  // pot), so they follow the configured pot count rather than the draw mode.
  if (kind === "swiss") {
    return buildSwissPots(teams, drawMode === "random" ? 1 : (ctx.swiss?.potCount ?? 1))
  }

  if (drawMode === "random") {
    return [{ label: "Pot", teamIds: teams.map((t) => t.id) }]
  }

  const sorted = [...teams].sort((a, b) => resolvePower(b) - resolvePower(a))

  if (kind === "group") {
    const gc = Math.max(2, ctx.groupCount ?? 2)
    const pots: Pot[] = []
    for (let i = 0; i < sorted.length; i += gc) {
      pots.push({
        label: `Pot ${pots.length + 1}`,
        teamIds: sorted.slice(i, i + gc).map((t) => t.id),
      })
    }
    return pots
  }

  // bracket seeded → two pots split by power
  const half = Math.ceil(sorted.length / 2)
  return [
    { label: "Pot 1", teamIds: sorted.slice(0, half).map((t) => t.id) },
    { label: "Pot 2", teamIds: sorted.slice(half).map((t) => t.id) },
  ]
}

// Pots for the group → knockout playoff draw, derived from current standings.
export function buildPlayoffPots(tournament: Tournament, teams: Team[]): Pot[] {
  if (!tournament.groups) return []
  const qpg = tournament.qualifiersPerGroup ?? 2
  const wc = tournament.wildcardCount ?? 0
  const pots: Pot[] = []
  for (let p = 0; p < qpg; p++) {
    const ids = tournament.groups
      .map((g) => g.standings[p]?.teamId)
      .filter((id): id is string => !!id)
    if (ids.length) pots.push({ label: rankLabel(p), teamIds: ids })
  }
  if (wc > 0) {
    const wcIds = selectWildcards(tournament.groups, qpg, wc, teams, tournament).map(
      (w) => w.team.id
    )
    if (wcIds.length) pots.push({ label: "Wildcards", teamIds: wcIds })
  }
  return pots
}

function rankLabel(p: number): string {
  if (p === 0) return "Group Winners"
  if (p === 1) return "Runners-up"
  return `Rank ${p + 1}`
}

// ─── Validation ──────────────────────────────────────────────────

// Returns i18n-key suffixes for any problems; empty array = ready to draw.
export function validatePots(pots: Pot[], expectedTeamCount: number): string[] {
  const errors: string[] = []
  const all = pots.flatMap((p) => p.teamIds)
  if (all.length !== expectedTeamCount) errors.push("unassigned")
  if (new Set(all).size !== all.length) errors.push("duplicate")
  if (pots.length > 1 && pots.some((p) => p.teamIds.length === 0)) errors.push("emptyPot")
  return errors
}

// ─── Draw plan ───────────────────────────────────────────────────

export function computeDrawPlan(pots: Pot[], ctx: CeremonyContext, rng: () => number): DrawPlan {
  if (ctx.kind === "group") {
    const gc = Math.max(2, ctx.groupCount ?? 2)
    if (ctx.drawRules) {
      const ruled = ruledGroupPlan(pots, gc, ctx, rng)
      if (ruled) return ruled
      return { ...groupPlan(pots, gc, rng), rulesIgnored: true }
    }
    return groupPlan(pots, gc, rng)
  }
  if (ctx.kind === "swiss") {
    return swissPlan(pots, ctx.swiss?.opponentCount ?? 0, ctx.swiss?.seed ?? 0)
  }
  const plan = bracketPlan(pots, ctx.drawMode, rng)
  return ctx.drawRules?.separateFirstRound ? separatePlan(plan, ctx, pots, rng) : plan
}

/**
 * A group draw under the category caps: the search places every team, then
 * the reveal goes pot by pot exactly as an ordinary draw does. Null when the
 * caps cannot be met with these pots.
 */
function ruledGroupPlan(
  pots: Pot[],
  gc: number,
  ctx: CeremonyContext,
  rng: () => number
): DrawPlan | null {
  const groups = drawGroupsWithRules(
    pots.map((p) => p.teamIds),
    gc,
    ctx.drawRules!,
    ctx.teams,
    rng
  )
  if (!groups) return null
  const groupOf = new Map<string, number>()
  groups.forEach((ids, g) => ids.forEach((id) => groupOf.set(id, g)))
  const sequence: DrawStep[] = pots.flatMap((pot, potIdx) =>
    shuffleWith(pot.teamIds, rng).map((teamId) => ({
      teamId,
      potIdx,
      targetLabel: groupName(groupOf.get(teamId) ?? 0),
    }))
  )
  // Slot by slot across groups, the layout the engine reads back (i → group i % gc).
  const maxSlots = Math.max(0, ...groups.map((g) => g.length))
  const orderedIds: string[] = []
  for (let slot = 0; slot < maxSlots; slot++) {
    for (let g = 0; g < gc; g++) {
      const id = groups[g][slot]
      if (id) orderedIds.push(id)
    }
  }
  return { sequence, orderedIds }
}

/** Re-deals a bracket plan's away sides so no first-round tie shares a category. */
function separatePlan(plan: DrawPlan, ctx: CeremonyContext, pots: Pot[], rng: () => number) {
  const ids = plan.orderedIds
  const count = ids.length
  const size = Math.pow(2, Math.ceil(Math.log2(Math.max(count, 2))))
  const byes = size - count
  const pairs: [string, string][] = []
  for (let i = byes; i + 1 < count; i += 2) pairs.push([ids[i], ids[i + 1]])
  const apart = pairApart(pairs, ctx.drawRules!, ctx.teams, rng)
  if (!apart) return { ...plan, rulesIgnored: true }
  const potOf = new Map<string, number>()
  pots.forEach((p, i) => p.teamIds.forEach((id) => potOf.set(id, i)))
  const orderedIds = [...ids.slice(0, byes), ...apart.flat()]
  const sequence: DrawStep[] = [
    ...plan.sequence.slice(0, byes),
    ...apart.flatMap(([home, away], i) => [
      { teamId: home, potIdx: potOf.get(home) ?? 0, targetLabel: `Match ${byes + i + 1}` },
      { teamId: away, potIdx: potOf.get(away) ?? 0, targetLabel: `Match ${byes + i + 1}` },
    ]),
  ]
  return { sequence, orderedIds }
}

/**
 * Swiss reveal: pot by pot, each team is drawn once and its whole opponent list
 * comes out with it — the shape of the real Champions League draw.
 *
 * The plan is derived from a pairing built with the config's own `seed`, which
 * is the same seed `buildSwissLeague` uses when the tournament is committed, so
 * the animation and the stored fixture can never diverge. `orderedIds` is only
 * the reveal order; unlike the bracket kinds nothing downstream re-derives the
 * fixture from it.
 */
export function swissPlan(pots: Pot[], opponentCount: number, seed: number): DrawPlan {
  const potIds = pots.map((p) => p.teamIds)
  const pairs = buildSwissPairings(potIds, opponentCount, makeRng(seed))

  const opponents = new Map<string, string[]>()
  for (const ids of potIds) for (const id of ids) opponents.set(id, [])
  for (const [home, away] of pairs ?? []) {
    opponents.get(home)?.push(away)
    opponents.get(away)?.push(home)
  }

  const sequence: DrawStep[] = []
  const orderedIds: string[] = []
  pots.forEach((pot, potIdx) => {
    for (const teamId of pot.teamIds) {
      const list = opponents.get(teamId) ?? []
      orderedIds.push(teamId)
      sequence.push({
        teamId,
        potIdx,
        targetLabel: `${list.length}`,
        opponentIds: list,
      })
    }
  })

  return { sequence, orderedIds }
}

function groupPlan(pots: Pot[], gc: number, rng: () => number): DrawPlan {
  const total = pots.reduce((n, p) => n + p.teamIds.length, 0)
  const base = Math.floor(total / gc)
  const extra = total % gc
  const slotsFor = (g: number) => (g < extra ? base + 1 : base)

  const groupSlots: string[][] = Array.from({ length: gc }, () => [])
  const sequence: DrawStep[] = []
  let gIdx = 0

  for (let p = 0; p < pots.length; p++) {
    const ids = shuffleWith(pots[p].teamIds, rng)
    for (const id of ids) {
      // find next group (cycling from gIdx) that still has a free slot
      for (let tries = 0; tries < gc; tries++) {
        const g = gIdx % gc
        if (groupSlots[g].length < slotsFor(g)) {
          groupSlots[g].push(id)
          sequence.push({ teamId: id, potIdx: p, targetLabel: groupName(g) })
          gIdx = (g + 1) % gc
          break
        }
        gIdx = (g + 1) % gc
      }
    }
  }

  // Interleave slot-by-slot across groups → matches engine round-robin
  // distribution (orderedTeams[i] → group i % gc).
  const maxSlots = Math.max(0, ...groupSlots.map((g) => g.length))
  const orderedIds: string[] = []
  for (let slot = 0; slot < maxSlots; slot++) {
    for (let g = 0; g < gc; g++) {
      const id = groupSlots[g][slot]
      if (id) orderedIds.push(id)
    }
  }

  return { sequence, orderedIds }
}

// Deterministic playoff plan for the "cross" seed mode: no RNG, no editable
// pots. Reveals the rotating cross matchups (A1–B2, B1–C2, …) in the same order
// that seedBracketFromGroups builds the bracket, so the animation and the
// committed result are always identical. `orderedIds` is fed back through the
// normal "manual" completion path, whose bye-front packing matches this layout.
export function computeCrossDrawPlan(tournament: Tournament, teams: Team[]): DrawPlan {
  const order = crossPlayoffOrder(tournament, teams)
  if (!order) return { sequence: [], orderedIds: [] }
  const { ids, byeCount } = order

  const pots = buildPlayoffPots(tournament, teams)
  const potOf = new Map<string, number>()
  pots.forEach((p, i) => p.teamIds.forEach((id) => potOf.set(id, i)))

  const sequence: DrawStep[] = []
  for (let i = 0; i < byeCount; i++) {
    sequence.push({ teamId: ids[i], potIdx: potOf.get(ids[i]) ?? 0, targetLabel: `BYE ${i + 1}` })
  }
  let matchNo = 1
  for (let i = byeCount; i < ids.length; i += 2) {
    const home = ids[i]
    const away = ids[i + 1]
    sequence.push({ teamId: home, potIdx: potOf.get(home) ?? 0, targetLabel: `Match ${matchNo}` })
    if (away) {
      sequence.push({ teamId: away, potIdx: potOf.get(away) ?? 0, targetLabel: `Match ${matchNo}` })
    }
    matchNo++
  }

  return { sequence, orderedIds: ids }
}

function bracketPlan(pots: Pot[], mode: DrawMode, rng: () => number): DrawPlan {
  const potOf = new Map<string, number>()
  pots.forEach((p, i) => p.teamIds.forEach((id) => potOf.set(id, i)))

  // Seed order: pot order is the seeding (strong → weak); shuffle within each
  // pot for variety. Random mode shuffles everything together.
  const seedOrder =
    mode === "random"
      ? shuffleWith(
          pots.flatMap((p) => p.teamIds),
          rng
        )
      : pots.flatMap((p) => shuffleWith(p.teamIds, rng))

  const count = seedOrder.length
  const size = Math.pow(2, Math.ceil(Math.log2(Math.max(count, 2))))
  const byes = size - count

  const byeTeams = seedOrder.slice(0, byes)
  const rest = seedOrder.slice(byes)

  const orderedIds: string[] = [...byeTeams]
  const sequence: DrawStep[] = byeTeams.map((id, i) => ({
    teamId: id,
    potIdx: potOf.get(id) ?? 0,
    targetLabel: `BYE ${i + 1}`,
  }))

  const half = Math.floor(rest.length / 2)
  for (let i = 0; i < half; i++) {
    const home = rest[i]
    const away = rest[rest.length - 1 - i]
    const matchNo = byes + i + 1
    orderedIds.push(home, away)
    sequence.push({ teamId: home, potIdx: potOf.get(home) ?? 0, targetLabel: `Match ${matchNo}` })
    sequence.push({ teamId: away, potIdx: potOf.get(away) ?? 0, targetLabel: `Match ${matchNo}` })
  }

  return { sequence, orderedIds }
}
