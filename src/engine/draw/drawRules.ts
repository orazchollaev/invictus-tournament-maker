// engine/draw/drawRules.ts
//
// Draw rules by team category: "no more than N teams of the same
// confederation in a group" (with a different limit per value — Europe may
// have two), and "teams of the same category cannot meet in the first
// knockout round".
//
// Groups are drawn by a depth-first search: pot by pot, each team tries the
// groups that still have room, its pot has not reached yet and its category
// has not filled, in random order, backing up when a later team is left with
// nowhere to go. The most constrained teams go first within a pot so the
// search rarely has to back up far. A search that runs out of options — or
// out of budget on an awkward field — reports it rather than bending a rule,
// and the caller falls back to an ordinary draw with a message.
//
// First-round pairings keep every home side where it is and re-deal the away
// sides, so a seeded draw keeps its pot-one-against-pot-two shape.
import type { Team } from "@/modules/teams/types"
import type { DrawType, Group, Round, Tournament } from "@/modules/tournament/types"
import { buildGroupFixture } from "@/engine/formats/groups"
import { legModeToCount } from "@/engine/core/legs"
import { resolvePower } from "@/engine/core/power"
import { shuffleWith } from "@/engine/core/utils"
import { isDoubleElimPhase } from "@/engine/phases/graph"

export interface DrawRules {
  /** The team category the rules read, e.g. "Confederation". */
  categoryKey: string
  /** Most teams sharing a value in one group. */
  maxPerGroup: number
  /** Per-value limits that differ from maxPerGroup, e.g. { UEFA: 2 }. */
  limits?: Record<string, number>
  /** Teams sharing a value cannot be paired in the first knockout round. */
  separateFirstRound?: boolean
}

/** "ok" — nothing to change or already fine; "redrawn" — changed to fit; "impossible" — left as drawn. */
export type DrawRulesOutcome = "ok" | "redrawn" | "impossible"

const SEARCH_BUDGET = 200_000

type CategoryOf = (teamId: string) => string | undefined

export function categoryLookup(teams: readonly Team[], key: string): CategoryOf {
  const map = new Map<string, string>()
  for (const t of teams) {
    const v = t.categories?.[key]
    if (v) map.set(t.id, v)
  }
  return (id) => map.get(id)
}

export function groupCap(rules: DrawRules, value: string): number {
  return rules.limits?.[value] ?? rules.maxPerGroup
}

/** Group sizes the engine fills: the first `total % count` groups take one extra. */
export function groupSizes(total: number, groupCount: number): number[] {
  const base = Math.floor(total / groupCount)
  const extra = total % groupCount
  return Array.from({ length: groupCount }, (_, g) => (g < extra ? base + 1 : base))
}

/**
 * Draws pots into groups under the category caps. Each pot spreads evenly —
 * at most ceil(pot / groups) of it in any one group — and the groups take the
 * sizes the engine gives them. Teams come back in each group in pot order.
 * Null when the rules cannot be met.
 */
export function drawGroupsWithRules(
  pots: string[][],
  groupCount: number,
  rules: DrawRules,
  teams: readonly Team[],
  rng: () => number = Math.random
): string[][] | null {
  const cat = categoryLookup(teams, rules.categoryKey)
  const total = pots.reduce((n, p) => n + p.length, 0)
  const sizes = groupSizes(total, groupCount)
  const groups: string[][] = sizes.map(() => [])
  const catCount: Map<string, number>[] = sizes.map(() => new Map())
  const potCount: number[][] = pots.map(() => new Array(groupCount).fill(0))
  const potCap = pots.map((p) => Math.ceil(p.length / groupCount))

  const freq = new Map<string, number>()
  for (const p of pots)
    for (const id of p) {
      const v = cat(id)
      if (v) freq.set(v, (freq.get(v) ?? 0) + 1)
    }
  const tightness = (id: string) => {
    const v = cat(id)
    return v ? (freq.get(v) ?? 0) / Math.max(1, groupCap(rules, v) * groupCount) : 0
  }
  const order = pots.flatMap((p, pot) =>
    shuffleWith(p, rng)
      .sort((a, b) => tightness(b) - tightness(a))
      .map((id) => ({ id, pot }))
  )

  let steps = 0
  const indices = Array.from({ length: groupCount }, (_, g) => g)
  function place(i: number): boolean {
    if (i === order.length) return true
    if (++steps > SEARCH_BUDGET) return false
    const { id, pot } = order[i]
    const v = cat(id)
    for (const g of shuffleWith(indices, rng)) {
      if (groups[g].length >= sizes[g] || potCount[pot][g] >= potCap[pot]) continue
      if (v && (catCount[g].get(v) ?? 0) >= groupCap(rules, v)) continue
      groups[g].push(id)
      potCount[pot][g]++
      if (v) catCount[g].set(v, (catCount[g].get(v) ?? 0) + 1)
      if (place(i + 1)) return true
      groups[g].pop()
      potCount[pot][g]--
      if (v) catCount[g].set(v, catCount[g].get(v)! - 1)
    }
    return false
  }

  if (!place(0)) return null
  // Back into pot order inside each group, the order the reveal fills them in.
  const potOf = new Map(order.map((o) => [o.id, o.pot]))
  return groups.map((g) => [...g].sort((a, b) => potOf.get(a)! - potOf.get(b)!))
}

/** How many teams sit above their category's cap, summed over groups. */
export function groupViolations(
  groups: string[][],
  rules: DrawRules,
  teams: readonly Team[]
): number {
  const cat = categoryLookup(teams, rules.categoryKey)
  let over = 0
  for (const ids of groups) {
    const count = new Map<string, number>()
    for (const id of ids) {
      const v = cat(id)
      if (v) count.set(v, (count.get(v) ?? 0) + 1)
    }
    for (const [v, n] of count) over += Math.max(0, n - groupCap(rules, v))
  }
  return over
}

function clashes(pair: [string, string], cat: CategoryOf): boolean {
  const a = cat(pair[0])
  return !!a && a === cat(pair[1])
}

/**
 * Re-deals the away sides so no pair shares a category. Pairs already clear
 * keep their opponent when they can. Null when it cannot be done.
 */
export function pairApart(
  pairs: [string, string][],
  rules: DrawRules,
  teams: readonly Team[],
  rng: () => number = Math.random
): [string, string][] | null {
  const cat = categoryLookup(teams, rules.categoryKey)
  if (!pairs.some((p) => clashes(p, cat))) return pairs.map((p) => [...p] as [string, string])
  const homes = pairs.map((p) => p[0])
  const aways = pairs.map((p) => p[1])
  const used = new Array(aways.length).fill(false)
  const chosen: number[] = new Array(homes.length)
  // Homes with a category go first: they are the ones that can clash.
  const order = homes.map((_, i) => i).sort((a, b) => +!!cat(homes[b]) - +!!cat(homes[a]))
  let steps = 0

  function assign(k: number): boolean {
    if (k === order.length) return true
    if (++steps > SEARCH_BUDGET) return false
    const i = order[k]
    const own = cat(homes[i])
    const candidates = [
      i,
      ...shuffleWith(
        aways.map((_, j) => j).filter((j) => j !== i),
        rng
      ),
    ]
    for (const j of candidates) {
      if (used[j]) continue
      if (own && own === cat(aways[j])) continue
      used[j] = true
      chosen[i] = j
      if (assign(k + 1)) return true
      used[j] = false
    }
    return false
  }

  if (!assign(0)) return null
  return homes.map((h, i) => [h, aways[chosen[i]]] as [string, string])
}

export function pairClashes(
  pairs: [string, string][],
  rules: DrawRules,
  teams: readonly Team[]
): number {
  const cat = categoryLookup(teams, rules.categoryKey)
  return pairs.filter((p) => clashes(p, cat)).length
}

// ─── Applying to a fixture ───────────────────────────────────────

/** The pots a group draw is made from: power bands for a seeded draw, one pot otherwise. */
export function groupDrawPots(
  ids: string[],
  groupCount: number,
  teams: readonly Team[],
  seeded: boolean
): string[][] {
  if (!seeded) return [[...ids]]
  const power = new Map(teams.map((t) => [t.id, resolvePower(t)]))
  const sorted = [...ids].sort((a, b) => (power.get(b) ?? 0) - (power.get(a) ?? 0))
  const pots: string[][] = []
  for (let i = 0; i < sorted.length; i += groupCount) pots.push(sorted.slice(i, i + groupCount))
  return pots
}

/**
 * Redraws a set of unplayed groups in place when they break the caps: same
 * group names and sizes, fresh fixtures for the new line-ups.
 */
export function enforceGroupRules(
  groups: Group[],
  rules: DrawRules,
  teams: readonly Team[],
  opts: { seeded: boolean; legs: number },
  rng: () => number = Math.random
): DrawRulesOutcome {
  if (groups.some((g) => g.matches.some((m) => m.result))) return "ok"
  const current = groups.map((g) => g.teamIds)
  if (!groupViolations(current, rules, teams)) return "ok"
  const ids = current.flat()
  const drawn = drawGroupsWithRules(
    groupDrawPots(ids, groups.length, teams, opts.seeded),
    groups.length,
    rules,
    teams,
    rng
  )
  if (!drawn) return "impossible"
  groups.forEach((g, i) => {
    g.teamIds = drawn[i]
    g.matches = buildGroupFixture(drawn[i], opts.legs)
    g.standings = drawn[i].map((teamId) => ({
      teamId,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      pts: 0,
    }))
  })
  return "redrawn"
}

/** Re-deals an unplayed first round so no tie pairs two teams of one category. */
export function enforceFirstRound(
  rounds: Round[],
  rules: DrawRules,
  teams: readonly Team[],
  rng: () => number = Math.random
): DrawRulesOutcome {
  const first = rounds[0]
  if (!first || !rules.separateFirstRound) return "ok"
  const real = first.matches.filter((m) => m.homeId && m.awayId)
  if (real.some((m) => m.result)) return "ok"
  const pairs = real.map((m) => [m.homeId!, m.awayId!] as [string, string])
  if (!pairClashes(pairs, rules, teams)) return "ok"
  const apart = pairApart(pairs, rules, teams, rng)
  if (!apart) return "impossible"
  real.forEach((m, i) => (m.awayId = apart[i][1]))
  return "redrawn"
}

function worst(a: DrawRulesOutcome, b: DrawRulesOutcome): DrawRulesOutcome {
  if (a === "impossible" || b === "impossible") return "impossible"
  return a === "redrawn" || b === "redrawn" ? "redrawn" : "ok"
}

/**
 * Brings a tournament's unplayed draws in line with its rules: the groups of
 * a group stage, a bracket's first round, a random knockout seeded from the
 * groups or a league table, and every custom phase still waiting for its
 * first result. Callers skip it for a draw the user placed by hand.
 */
export function applyDrawRules(
  t: Tournament,
  teams: readonly Team[],
  rng: () => number = Math.random
): DrawRulesOutcome {
  const rules = t.drawRules
  if (!rules) return "ok"
  let out: DrawRulesOutcome = "ok"
  const seeded = (type?: DrawType) => type === "seeded"

  if (t.format === "custom") {
    for (const phase of t.phases ?? []) {
      if (phase.status !== "active") continue
      const cfg = phase.config
      if (cfg.kind === "group" && phase.groups) {
        out = worst(
          out,
          enforceGroupRules(
            phase.groups,
            rules,
            teams,
            { seeded: cfg.group.seedMode === "seeded", legs: legModeToCount(cfg.group.legMode) },
            rng
          )
        )
      } else if (cfg.kind === "knockout" && !isDoubleElimPhase(phase) && phase.rounds) {
        out = worst(out, enforceFirstRound(phase.rounds, rules, teams, rng))
      }
    }
    return out
  }

  if (t.format === "group+bracket" && t.groups && !t.groupsDone) {
    out = worst(
      out,
      enforceGroupRules(
        t.groups,
        rules,
        teams,
        { seeded: seeded(t.drawType), legs: legModeToCount(t.groupLegMode ?? "single") },
        rng
      )
    )
  }

  if (t.doubleElim || !t.rounds.length) return out
  const randomKnockout =
    t.format === "bracket" ||
    (t.format === "group+bracket" && t.groupsDone && t.playoffSeedMode === "random") ||
    (t.leaguePlayoff?.started && t.leaguePlayoff.seedMode === "random") ||
    (t.tiers?.[0]?.playoff?.started && t.tiers[0].playoff.seedMode === "random")
  if (randomKnockout) out = worst(out, enforceFirstRound(t.rounds, rules, teams, rng))
  return out
}

/** Quick check for the settings sheet: can a field of `ids` be drawn into `groupCount` groups at all? */
export function groupRulesFeasible(
  ids: string[],
  groupCount: number,
  rules: DrawRules,
  teams: readonly Team[],
  seeded: boolean
): boolean {
  if (groupCount < 1 || !ids.length) return true
  let seed = 7
  const rng = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  return !!drawGroupsWithRules(
    groupDrawPots(ids, groupCount, teams, seeded),
    groupCount,
    rules,
    teams,
    rng
  )
}
