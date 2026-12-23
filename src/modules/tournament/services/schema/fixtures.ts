// modules/tournament/services/schema/fixtures.ts
//
// Checking stored results, matches, tables and rounds.
import type {
  MatchResult,
  GroupMatch,
  Match,
  GroupStanding,
  Group,
  LeagueMatchday,
  League,
  Round,
  LeagueTier,
} from "@/modules/tournament/types"
import { isObject, str, strOrNull, num, stringArray, arr } from "./readers"
import { packStats } from "@/engine/events/packStats"
import { isIsoDate } from "@/engine/season/schedule"
import { groupName } from "@/engine"

/**
 * A result is either absent, explicitly unplayed (null), or a pair of scores.
 * Anything else — a string score from a very old build, an object with no
 * numbers — reads as unplayed rather than as a NaN that spreads through every
 * table on the page.
 */
function normalizeResult(value: unknown): MatchResult | null {
  if (!isObject(value)) return null
  if (typeof value.home !== "number" || typeof value.away !== "number") return null
  if (!Number.isFinite(value.home) || !Number.isFinite(value.away)) return null
  // Passed through as-is beyond the score: stats, events and penalties are read
  // defensively everywhere and re-derivable, so a partial one is not fatal.
  const result = value as unknown as MatchResult
  // A report saved as an object by an older build is repacked as it comes in,
  // so it never sits in memory (or goes back to disk) at ~6 KB per match.
  // One that cannot be packed (hand-edited, from a build with other fields)
  // is left as it was: readers accept both forms.
  if (result.stats !== null && typeof result.stats === "object") {
    try {
      result.stats = packStats(result.stats)
      repackedResults++
    } catch {
      // keep the unpacked report
    }
  }
  return result
}

/**
 * Count of reports repacked so far. A caller that parses a record reads it
 * before and after: a difference means the record on disk is still the old,
 * large form and is worth rewriting once.
 */
let repackedResults = 0

export function repackedResultCount(): number {
  return repackedResults
}

/** A hand-set date and venue survive only when they are usable. */
function readCalendar(value: Record<string, unknown>, match: { date?: string; venue?: string }) {
  if (isIsoDate(value.date)) match.date = value.date
  if (typeof value.venue === "string" && value.venue.trim()) match.venue = value.venue.slice(0, 80)
}

function normalizeGroupMatch(value: unknown): GroupMatch | null {
  if (!isObject(value)) return null
  const id = str(value.id)
  const homeId = str(value.homeId)
  const awayId = str(value.awayId)
  // A group match with a missing side is not a bye, it is corrupt — a group
  // fixture is always between two real teams.
  if (!id || !homeId || !awayId) return null
  const match: GroupMatch = { id, homeId, awayId, result: normalizeResult(value.result) }
  readCalendar(value, match)
  return match
}

export function normalizeMatch(value: unknown): Match | null {
  if (!isObject(value)) return null
  const id = str(value.id)
  if (!id) return null
  const match: Match = {
    id,
    homeId: strOrNull(value.homeId),
    awayId: strOrNull(value.awayId),
    result: normalizeResult(value.result),
  }
  // Three meanings to preserve exactly: absent = single leg, null = leg 2 not
  // played yet, object = played. Collapsing any two of them silently turns a
  // two-legged tie into a one-legged one, or the reverse.
  if ("leg2Result" in value && value.leg2Result !== undefined) {
    match.leg2Result = normalizeResult(value.leg2Result)
    if (value.awayGoals === true) match.awayGoals = true
  }
  readCalendar(value, match)
  return match
}

function normalizeStanding(value: unknown): GroupStanding | null {
  if (!isObject(value)) return null
  const teamId = str(value.teamId)
  if (!teamId) return null
  return {
    teamId,
    played: num(value.played, 0),
    won: num(value.won, 0),
    drawn: num(value.drawn, 0),
    lost: num(value.lost, 0),
    gf: num(value.gf, 0),
    ga: num(value.ga, 0),
    gd: num(value.gd, 0),
    pts: num(value.pts, 0),
  }
}

function normalizeGroup(value: unknown, idx: number): Group | null {
  if (!isObject(value)) return null
  const teamIds = stringArray(value.teamIds)
  if (!teamIds.length) return null
  return {
    name: str(value.name) ?? groupName(idx),
    teamIds,
    matches: arr(value.matches)
      .map(normalizeGroupMatch)
      .filter((m): m is GroupMatch => m !== null),
    standings: arr(value.standings)
      .map(normalizeStanding)
      .filter((s): s is GroupStanding => s !== null),
  }
}

export function normalizeGroups(value: unknown): Group[] | undefined {
  if (!Array.isArray(value)) return undefined
  const groups = arr(value)
    .map((g, i) => normalizeGroup(g, i))
    .filter((g): g is Group => g !== null)
  return groups.length ? groups : undefined
}

function normalizeMatchday(value: unknown, idx: number): LeagueMatchday | null {
  if (!isObject(value)) return null
  return {
    name: str(value.name) ?? `Matchday ${idx + 1}`,
    matches: arr(value.matches)
      .map(normalizeGroupMatch)
      .filter((m): m is GroupMatch => m !== null),
  }
}

export function normalizeLeague(value: unknown): League | undefined {
  if (!isObject(value)) return undefined
  const matchdays = arr(value.matchdays)
    .map((md, i) => normalizeMatchday(md, i))
    .filter((md): md is LeagueMatchday => md !== null)
  return {
    matchdays,
    standings: arr(value.standings)
      .map(normalizeStanding)
      .filter((s): s is GroupStanding => s !== null),
    legMode: (str(value.legMode) ?? "single") as League["legMode"],
  }
}

function normalizeRound(value: unknown, idx: number): Round | null {
  if (!isObject(value)) return null
  const matches = arr(value.matches)
    .map(normalizeMatch)
    .filter((m): m is Match => m !== null)
  if (!matches.length) return null
  return {
    name: str(value.name) ?? `Round ${idx + 1}`,
    matches,
    ...(value.drawn === true ? { drawn: true } : {}),
  }
}

export function normalizeRounds(value: unknown): Round[] {
  return arr(value)
    .map((r, i) => normalizeRound(r, i))
    .filter((r): r is Round => r !== null)
}

export function normalizeTier(value: unknown, idx: number): LeagueTier | null {
  if (!isObject(value)) return null
  const league = normalizeLeague(value.league)
  if (!league) return null
  return {
    name: str(value.name) ?? `Division ${idx + 1}`,
    teamIds: stringArray(value.teamIds),
    league,
    playoff: isObject(value.playoff)
      ? (value.playoff as unknown as LeagueTier["playoff"])
      : undefined,
  }
}
