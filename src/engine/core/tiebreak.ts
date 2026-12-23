// engine/core/tiebreak.ts
//
// How a table separates teams level on points, as an ordered list of
// criteria the user can rearrange. Points always come first; the list says
// what decides after them. Shared by group and league tables.
//
// Head-to-head is the one criterion that is a table of its own: it ranks the
// tied teams on a mini-table of their matches against each other, and when
// that splits only some of them it is applied again to the ones still level,
// among just those teams (the UEFA rule). Every other criterion is a single
// number per team.
import type {
  GroupMatch,
  GroupStanding,
  LegacyTiebreaker,
  MatchResult,
  Tiebreaker,
  TiebreakerCriterion,
} from "@/modules/tournament/types"
import { deriveFromStats } from "@/engine/events/packStats"

export const TIEBREAKER_CRITERIA: readonly TiebreakerCriterion[] = [
  "h2h",
  "gd",
  "gf",
  "awayGoals",
  "wins",
  "fairPlay",
  "lots",
]

export const DEFAULT_TIEBREAKER: Tiebreaker = ["gd", "gf"]

/**
 * Reads any stored tiebreaker — the two presets older builds saved, or an
 * ordered list — into a clean list: known criteria only, each once.
 */
export function normalizeTiebreaker(raw: unknown): Tiebreaker {
  if (raw === "head-to-head") return ["h2h", "gd", "gf"]
  if (raw === "goal-diff") return [...DEFAULT_TIEBREAKER]
  if (!Array.isArray(raw)) return [...DEFAULT_TIEBREAKER]
  const out: Tiebreaker = []
  for (const c of raw) {
    if (TIEBREAKER_CRITERIA.includes(c as TiebreakerCriterion) && !out.includes(c)) out.push(c)
  }
  return out
}

export function sameTiebreaker(
  a: Tiebreaker | LegacyTiebreaker | undefined,
  b: Tiebreaker | LegacyTiebreaker | undefined
): boolean {
  const x = normalizeTiebreaker(a)
  const y = normalizeTiebreaker(b)
  return x.length === y.length && x.every((c, i) => c === y[i])
}

export interface TableRules {
  winPts: number
  drawPts: number
  lossPts: number
}

/** Fair-play points against a side: 1 per yellow, 3 per red. Lower is better. */
function cardPoints(result: MatchResult): { home: number; away: number } {
  const fromStats = deriveFromStats("fairPlay", result, (stats) => {
    const pts = { home: 0, away: 0 }
    for (const l of stats.lines) pts[l.side] += l.yellow + 3 * l.red
    return pts
  })
  if (fromStats) return fromStats
  const pts = { home: 0, away: 0 }
  for (const r of result.reds ?? []) pts[r.side] += 3
  return pts
}

/** A stable pseudo-random draw: the same teams in the same fixture always draw the same lots. */
function lotsValue(teamId: string, salt: string): number {
  let h = 2166136261
  const s = `${salt}:${teamId}`
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function h2hTable(ids: Set<string>, matches: GroupMatch[], rules: TableRules) {
  const stats = new Map<string, { pts: number; gd: number; gf: number }>()
  for (const id of ids) stats.set(id, { pts: 0, gd: 0, gf: 0 })
  for (const m of matches) {
    if (!m.result || !ids.has(m.homeId) || !ids.has(m.awayId)) continue
    const { home, away } = m.result
    const h = stats.get(m.homeId)!
    const a = stats.get(m.awayId)!
    h.gf += home
    h.gd += home - away
    a.gf += away
    a.gd += away - home
    if (home > away) {
      h.pts += rules.winPts
      a.pts += rules.lossPts
    } else if (away > home) {
      a.pts += rules.winPts
      h.pts += rules.lossPts
    } else {
      h.pts += rules.drawPts
      a.pts += rules.drawPts
    }
  }
  return stats
}

/** Splits an already sorted list into runs the comparator calls equal. */
function runs<T>(sorted: T[], cmp: (a: T, b: T) => number): T[][] {
  const out: T[][] = []
  let i = 0
  while (i < sorted.length) {
    let j = i + 1
    while (j < sorted.length && cmp(sorted[i], sorted[j]) === 0) j++
    out.push(sorted.slice(i, j))
    i = j
  }
  return out
}

interface Ctx {
  matches: GroupMatch[]
  rules: TableRules
  salt: string
  awayGoals?: Map<string, number>
  fairPlay?: Map<string, number>
}

function teamTotals(ctx: Ctx, kind: "awayGoals" | "fairPlay"): Map<string, number> {
  const cached = ctx[kind]
  if (cached) return cached
  const totals = new Map<string, number>()
  const add = (id: string, n: number) => totals.set(id, (totals.get(id) ?? 0) + n)
  for (const m of ctx.matches) {
    if (!m.result) continue
    if (kind === "awayGoals") add(m.awayId, m.result.away)
    else {
      const pts = cardPoints(m.result)
      add(m.homeId, pts.home)
      add(m.awayId, pts.away)
    }
  }
  ctx[kind] = totals
  return totals
}

/** Higher is better for every key, so fair play is negated. */
function keyOf(c: Exclude<TiebreakerCriterion, "h2h">, ctx: Ctx): (s: GroupStanding) => number {
  switch (c) {
    case "gd":
      return (s) => s.gd
    case "gf":
      return (s) => s.gf
    case "wins":
      return (s) => s.won
    case "awayGoals": {
      const t = teamTotals(ctx, "awayGoals")
      return (s) => t.get(s.teamId) ?? 0
    }
    case "fairPlay": {
      const t = teamTotals(ctx, "fairPlay")
      return (s) => -(t.get(s.teamId) ?? 0)
    }
    case "lots":
      return (s) => lotsValue(s.teamId, ctx.salt)
  }
}

function rankTied(tied: GroupStanding[], criteria: Tiebreaker, ctx: Ctx): GroupStanding[] {
  if (tied.length < 2) return tied
  if (criteria.length === 0) return [...tied].sort((a, b) => a.teamId.localeCompare(b.teamId))
  const [c, ...rest] = criteria

  if (c === "h2h") {
    const table = h2hTable(new Set(tied.map((s) => s.teamId)), ctx.matches, ctx.rules)
    const cmp = (a: GroupStanding, b: GroupStanding) => {
      const ha = table.get(a.teamId)!
      const hb = table.get(b.teamId)!
      return hb.pts - ha.pts || hb.gd - ha.gd || hb.gf - ha.gf
    }
    return runs([...tied].sort(cmp), cmp).flatMap((level) =>
      // A smaller set still level gets its own mini-table first.
      level.length < tied.length ? rankTied(level, criteria, ctx) : rankTied(level, rest, ctx)
    )
  }

  const key = keyOf(c, ctx)
  const cmp = (a: GroupStanding, b: GroupStanding) => key(b) - key(a)
  return runs([...tied].sort(cmp), cmp).flatMap((level) => rankTied(level, rest, ctx))
}

/**
 * Sorts a table in place: points, then the tiebreaker list in order, then the
 * team id so the order never depends on the order rows happened to be in.
 */
export function sortTable(
  standings: GroupStanding[],
  matches: GroupMatch[],
  tiebreaker: Tiebreaker | LegacyTiebreaker | undefined,
  rules: TableRules
) {
  const criteria = normalizeTiebreaker(tiebreaker)
  const ctx: Ctx = { matches, rules, salt: matches[0]?.id ?? "" }
  standings.sort((a, b) => b.pts - a.pts)
  const cmp = (a: GroupStanding, b: GroupStanding) => b.pts - a.pts
  const sorted = runs([...standings], cmp).flatMap((level) => rankTied(level, criteria, ctx))
  standings.splice(0, standings.length, ...sorted)
}
