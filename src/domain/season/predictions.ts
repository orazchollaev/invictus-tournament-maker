// domain/season/predictions.ts
//
// The predictions game: before a ball is kicked the user calls each table's
// order, who reaches the last rounds and who wins it; once results are in,
// the picks are scored. Picks travel between friends as a short code built
// from team positions in the field sorted by name, so two players of the
// same tournament can compare without sharing anything else.
import type { PredictionPicks, Tournament } from "@/domain/types/tournament"

/** A table the user can call: a group, or the league / Swiss table. */
export interface PredictionTable {
  /** Group index as a string, or "league". */
  key: string
  /** As stored: an engine label. */
  name: string
  teamIds: string[]
  /** Places that go through; 0 when none do (a league). */
  qualify: number
}

export interface PredictionShape {
  tables: PredictionTable[]
  /**
   * Knockout rounds worth calling, by distance from the final: 0 = the two
   * finalists, 1 = the four semifinalists, 2 = the eight quarterfinalists.
   */
  reach: number[]
  /** Teams entering the knockout: caps a round's picks when byes leave it short. */
  bracketSize: number
  champion: boolean
}

export interface PredictionScore {
  total: number
  /** Points still possible plus points scored: the ceiling for these picks. */
  max: number
  tables: number
  reach: number
  champion: number
  /** Whether anything has been decided yet. */
  started: boolean
}

export const PREDICTION_POINTS = {
  exactPlace: 2,
  qualified: 1,
  /** By distance from the final. */
  reach: [6, 4, 2],
  champion: 10,
} as const

/** How many teams reach round `distance` from the final in a full bracket. */
export function reachSize(distance: number): number {
  return 2 ** (distance + 1)
}

/**
 * How many teams to call for round `distance`: a full round's worth, or the
 * whole knockout field when byes leave the first round short of one.
 */
export function reachCount(shape: PredictionShape, distance: number): number {
  return Math.min(reachSize(distance), shape.bracketSize)
}

function bracketSize(t: Tournament, rounds: number): number {
  if (t.format === "bracket") return t.teamIds.length
  if (t.format === "group+bracket" && t.groups?.length)
    return t.groups.length * (t.qualifiersPerGroup ?? 2) + (t.wildcardCount ?? 0)
  return t.leaguePlayoff?.qualifierCount ?? 2 ** rounds
}

function bracketRoundCount(t: Tournament): number {
  if (t.rounds.length) return t.rounds.length
  if (t.groups?.length) {
    const size = t.groups.length * (t.qualifiersPerGroup ?? 2) + (t.wildcardCount ?? 0)
    return size > 1 ? Math.ceil(Math.log2(size)) : 0
  }
  return 0
}

/** Which picks a tournament offers. Custom, multi-tier and double-elimination have none. */
export function predictionShape(t: Tournament): PredictionShape | null {
  if (t.format === "custom" || t.tiers?.length || t.doubleElim) return null

  const tables: PredictionTable[] = []
  if (t.format === "group+bracket") {
    const qualify = t.qualifiersPerGroup ?? 2
    t.groups?.forEach((g, i) =>
      tables.push({ key: String(i), name: g.name, teamIds: [...g.teamIds], qualify })
    )
  } else if ((t.format === "league" || t.format === "swiss") && t.league) {
    tables.push({ key: "league", name: "league", teamIds: [...t.teamIds], qualify: 0 })
  }

  const rounds = t.format === "league" && !t.leaguePlayoff?.enabled ? 0 : bracketRoundCount(t)
  const reach: number[] = []
  // A pure bracket's first round holds every team, so calling it says nothing.
  const deepest = Math.min(2, rounds - (t.format === "bracket" ? 2 : 1))
  for (let d = deepest; d >= 0; d--) reach.push(d)

  return { tables, reach, bracketSize: bracketSize(t, rounds), champion: true }
}

/** A table's final order, or null while it is still being played. */
export function tableDone(t: Tournament, key: string): string[] | null {
  if (key === "league") {
    const league = t.league
    if (!league || !league.matchdays.every((md) => md.matches.every((m) => m.result))) return null
    return league.standings.map((s) => s.teamId)
  }
  const group = t.groups?.[Number(key)]
  if (!group || !group.matches.length || !group.matches.every((m) => m.result)) return null
  return group.standings.map((s) => s.teamId)
}

/**
 * Teams that reached the round `distance` from the final, once all of them are
 * known. In the first round a match with one side is a bye, and the team that
 * has it reached the round as surely as anyone playing in it; an empty slot
 * there, or a missing side in any later round, is still to be decided.
 */
export function reachedRound(t: Tournament, distance: number): Set<string> | null {
  const index = t.rounds.length - 1 - distance
  const round = t.rounds[index]
  if (!round?.matches.length) return null
  const ids: string[] = []
  for (const m of round.matches) {
    const sides = [m.homeId, m.awayId].filter((id): id is string => !!id)
    if (sides.length < (index === 0 ? 1 : 2)) return null
    ids.push(...sides)
  }
  return new Set(ids)
}

/** Score picks against the results so far. Undecided parts count toward `max` only. */
export function scorePredictions(t: Tournament, picks: PredictionPicks): PredictionScore {
  const score: PredictionScore = {
    total: 0,
    max: 0,
    tables: 0,
    reach: 0,
    champion: 0,
    started: false,
  }
  const shape = predictionShape(t)
  if (!shape) return score

  for (const table of shape.tables) {
    const called = picks.tables?.[table.key] ?? []
    const actual = tableDone(t, table.key)
    const perTeam = PREDICTION_POINTS.exactPlace + (table.qualify ? PREDICTION_POINTS.qualified : 0)
    if (!actual) {
      score.max += called.length * perTeam
      continue
    }
    score.started = true
    called.forEach((id, place) => {
      let pts = 0
      if (actual[place] === id) pts += PREDICTION_POINTS.exactPlace
      if (table.qualify) {
        const actualPlace = actual.indexOf(id)
        const calledThrough = place < table.qualify
        const wentThrough = actualPlace >= 0 && actualPlace < table.qualify
        if (calledThrough && wentThrough) pts += PREDICTION_POINTS.qualified
      }
      score.tables += pts
      score.max += pts
    })
  }

  for (const d of shape.reach) {
    const called = picks.reach?.[d] ?? []
    const pts = PREDICTION_POINTS.reach[d] ?? 0
    const actual = reachedRound(t, d)
    if (!actual) {
      score.max += called.length * pts
      continue
    }
    score.started = true
    const hits = called.filter((id) => actual.has(id)).length * pts
    score.reach += hits
    score.max += hits
  }

  if (picks.champion) {
    if (t.winnerId) {
      score.started = true
      if (t.winnerId === picks.champion) score.champion = PREDICTION_POINTS.champion
      score.max += score.champion
    } else {
      score.max += PREDICTION_POINTS.champion
    }
  }

  score.total = score.tables + score.reach + score.champion
  return score
}

/** Whether there is anything picked at all. */
export function hasPicks(picks: PredictionPicks | undefined): boolean {
  if (!picks) return false
  return (
    !!picks.champion ||
    Object.values(picks.tables ?? {}).some((l) => l.length) ||
    Object.values(picks.reach ?? {}).some((l) => l.length)
  )
}

// ─── Share code ─────────────────────────────────────────────────────
//
// Team ids are random per device, so a code built on them only ever worked
// on the phone that made it. Codes name teams by their place in the field
// sorted by team name instead — the one thing two friends running the same
// tournament on their own phones share. P1 codes (positions in the device's
// own team list) are still read, for codes made on this same device.

const CODE_PREFIX = "P2"
const LEGACY_PREFIX = "P1"

/** What a code needs of a team: its id here, and the name every device agrees on. */
export interface CodeTeam {
  id: string
  name: string
}

function fingerprint(parts: string[]): string {
  let h = 2166136261
  for (const ch of parts.join("|")) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(36)
}

/** The field ordered by team name (then id, for twins): the code's alphabet. */
function codeOrder(t: Tournament, teams: CodeTeam[]): { ids: string[]; names: string[] } {
  const nameOf = new Map(teams.map((tm) => [tm.id, tm.name.trim().toLowerCase()]))
  const rows = t.teamIds.map((id) => ({ id, name: nameOf.get(id) ?? id }))
  rows.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.id < b.id ? -1 : 1))
  return { ids: rows.map((r) => r.id), names: rows.map((r) => r.name) }
}

function toBase64Url(s: string): string {
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function fromBase64Url(s: string): string {
  const b = s.replace(/-/g, "+").replace(/_/g, "/")
  return atob(b + "=".repeat((4 - (b.length % 4)) % 4))
}

/** Picks as a code a friend can paste into the same tournament on their own device. */
export function encodePicks(t: Tournament, picks: PredictionPicks, teams: CodeTeam[]): string {
  const order = codeOrder(t, teams)
  const index = new Map(order.ids.map((id, i) => [id, i]))
  const idx = (ids: string[]) => ids.map((id) => index.get(id) ?? -1).filter((i) => i >= 0)
  const body: Record<string, unknown> = {}
  if (picks.champion && index.has(picks.champion)) body.c = index.get(picks.champion)
  const tables = Object.entries(picks.tables ?? {}).filter(([, ids]) => ids.length)
  if (tables.length) body.t = Object.fromEntries(tables.map(([k, ids]) => [k, idx(ids)]))
  const reach = Object.entries(picks.reach ?? {}).filter(([, ids]) => ids.length)
  if (reach.length) body.r = Object.fromEntries(reach.map(([k, ids]) => [k, idx(ids)]))
  return `${CODE_PREFIX}.${fingerprint(order.names)}.${toBase64Url(JSON.stringify(body))}`
}

/** The picks in a code, or null when it is broken or made for another tournament. */
export function decodePicks(
  t: Tournament,
  code: string,
  teams: CodeTeam[]
): PredictionPicks | null {
  const [prefix, print, payload] = code.trim().split(".")
  if (!payload) return null
  let alphabet: string[]
  if (prefix === CODE_PREFIX) {
    const order = codeOrder(t, teams)
    if (print !== fingerprint(order.names)) return null
    alphabet = order.ids
  } else if (prefix === LEGACY_PREFIX) {
    if (print !== fingerprint(t.teamIds)) return null
    alphabet = t.teamIds
  } else return null
  let body: unknown
  try {
    body = JSON.parse(fromBase64Url(payload))
  } catch {
    return null
  }
  if (!body || typeof body !== "object") return null
  const raw = body as Record<string, unknown>
  const id = (i: unknown) => (typeof i === "number" ? alphabet[i] : undefined)
  const ids = (v: unknown) => (Array.isArray(v) ? v.map(id).filter((x): x is string => !!x) : [])
  const record = (v: unknown) =>
    v && typeof v === "object"
      ? Object.fromEntries(
          Object.entries(v as Record<string, unknown>).map(([k, l]) => [k, ids(l)])
        )
      : undefined
  return normalizePicks(
    { champion: id(raw.c), tables: record(raw.t), reach: record(raw.r) },
    t.teamIds
  )
}

/** Picks read from storage or a code: unknown teams and duplicates dropped. */
export function normalizePicks(value: unknown, teamIds: string[]): PredictionPicks {
  const known = new Set(teamIds)
  const out: PredictionPicks = {}
  if (!value || typeof value !== "object") return out
  const raw = value as Record<string, unknown>
  const list = (v: unknown) =>
    Array.isArray(v)
      ? [...new Set(v.filter((x): x is string => typeof x === "string" && known.has(x)))]
      : []
  const record = (v: unknown) => {
    if (!v || typeof v !== "object") return undefined
    const entries = Object.entries(v as Record<string, unknown>)
      .map(([k, l]) => [k, list(l)] as const)
      .filter(([, l]) => l.length)
    return entries.length ? Object.fromEntries(entries) : undefined
  }
  if (typeof raw.champion === "string" && known.has(raw.champion)) out.champion = raw.champion
  const tables = record(raw.tables)
  if (tables) out.tables = tables
  const reach = record(raw.reach)
  if (reach) out.reach = reach
  return out
}
