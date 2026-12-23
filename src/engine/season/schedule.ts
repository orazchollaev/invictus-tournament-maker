// engine/season/schedule.ts
//
// The fixture calendar: a date and a venue for every match. Nothing is stored
// per match unless the user set it by hand. The rest is derived from the
// tournament's schedule (a start date, the days between matchdays and the
// host stadiums), so rounds drawn later (a bracket seeded from the groups, a
// new phase) get their dates without anything rewriting them.
import type {
  FixtureSchedule,
  Group,
  GroupMatch,
  League,
  Match,
  MatchResult,
  Round,
  Tournament,
} from "@/modules/tournament/types"
import { topoOrder } from "@/engine/phases/graph"

/** One leg on the calendar. */
export interface CalendarEntry {
  match: Match | GroupMatch
  leg: 1 | 2
  homeId: string | null
  awayId: string | null
  result: MatchResult | null
  /** The group, matchday or round it belongs to, as stored (an engine label). */
  stage: string
  /** Matchday number in play order, 0-based: what the derived date counts from. */
  slot: number
  /** ISO date, yyyy-mm-dd. */
  date?: string
  venue?: string
}

/** Days between matchdays (and between the legs of a tie) when no schedule says otherwise. */
export const DEFAULT_MATCHDAY_GAP = 7
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

export function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && ISO_DATE.test(value) && !isNaN(Date.parse(value))
}

/** `iso` moved by `days`, in UTC so a time zone can never shift it by one. */
export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

type Tie = { match: Match | GroupMatch; stage: string; slot: number; twoLegs: boolean }

/** Group matches are stored matchday by matchday, floor(n/2) to a matchday. */
function groupTies(groups: Group[], base: number, out: Tie[]): number {
  let span = 0
  for (const group of groups) {
    const perRound = Math.floor(group.teamIds.length / 2) || group.matches.length || 1
    group.matches.forEach((match, i) => {
      const day = Math.floor(i / perRound)
      span = Math.max(span, day + 1)
      out.push({ match, stage: group.name, slot: base + day, twoLegs: false })
    })
  }
  return base + span
}

function leagueTies(leagues: League[], base: number, out: Tie[]): number {
  let span = 0
  for (const league of leagues) {
    league.matchdays.forEach((md, i) => {
      span = Math.max(span, i + 1)
      md.matches.forEach((match) =>
        out.push({ match, stage: md.name, slot: base + i, twoLegs: false })
      )
    })
  }
  return base + span
}

/** One matchday per round (two when two-legged); a third-place tie goes just before the final. */
function knockoutTies(rounds: Round[], third: Match | undefined, start: number, out: Tie[]) {
  let base = start
  const push = (matches: Match[], stage: string) => {
    if (!matches.length) return
    for (const match of matches) {
      out.push({ match, stage, slot: base, twoLegs: match.leg2Result !== undefined })
    }
    base += matches.some((m) => m.leg2Result !== undefined) ? 2 : 1
  }
  rounds.forEach((round, i) => {
    if (third && i === rounds.length - 1) push([third], "thirdPlace")
    push(round.matches, round.name)
  })
  if (third && !rounds.length) push([third], "thirdPlace")
  return base
}

/** Every tie in play order, each with the matchday it falls on. */
function orderedTies(t: Tournament): Tie[] {
  const out: Tie[] = []
  let base = 0
  if (t.groups?.length) base = groupTies(t.groups, base, out)
  const leagues = t.tiers?.length ? t.tiers.map((tier) => tier.league) : t.league ? [t.league] : []
  if (leagues.length) base = leagueTies(leagues, base, out)
  base = knockoutTies(t.rounds, t.thirdPlaceMatch, base, out)

  // Custom phases follow the graph, not the order they were added in: each
  // starts once the latest of the phases feeding it is over, so two phases fed
  // by the same one (parallel groups, a cup beside a plate) share their dates.
  const phases = t.phases ?? []
  const edges = t.phaseEdges ?? []
  const end = new Map<string, number>()
  for (const phase of topoOrder(phases, edges) ?? phases) {
    let at = base
    for (const e of edges) {
      if (e.toPhaseId === phase.id) at = Math.max(at, end.get(e.fromPhaseId) ?? base)
    }
    if (phase.groups?.length) at = groupTies(phase.groups, at, out)
    if (phase.league) at = leagueTies([phase.league], at, out)
    at = knockoutTies(phase.rounds ?? [], phase.thirdPlaceMatch, at, out)
    end.set(phase.id, at)
  }
  return out
}

/**
 * The tournament's calendar, leg by leg in play order. A date or venue set on
 * the match wins; otherwise the schedule supplies one, the venues taken in
 * turn. Without a schedule, only hand-set dates and venues appear.
 */
export function buildCalendar(t: Tournament): CalendarEntry[] {
  const schedule: FixtureSchedule | undefined = t.schedule
  const gap = schedule?.daysBetween ?? DEFAULT_MATCHDAY_GAP
  const venues = schedule?.venues?.filter((v) => v.trim()) ?? []
  let venueTurn = 0
  const nextVenue = () => (venues.length ? venues[venueTurn++ % venues.length] : undefined)

  const out: CalendarEntry[] = []
  for (const tie of orderedTies(t)) {
    const m = tie.match
    const derived = schedule ? addDays(schedule.startDate, tie.slot * gap) : undefined
    const date = m.date ?? derived
    const autoVenue = nextVenue()
    out.push({
      match: m,
      leg: 1,
      homeId: m.homeId,
      awayId: m.awayId,
      result: m.result,
      stage: tie.stage,
      slot: tie.slot,
      date,
      venue: m.venue ?? autoVenue,
    })
    if (tie.twoLegs) {
      out.push({
        match: m,
        leg: 2,
        homeId: m.awayId,
        awayId: m.homeId,
        result: (m as Match).leg2Result ?? null,
        stage: tie.stage,
        slot: tie.slot + 1,
        date: date ? addDays(date, gap) : undefined,
        venue: nextVenue(),
      })
    }
  }
  return out
}

/** The calendar keyed by match id, leg 1 only: what a fixture row shows under itself. */
export function calendarByMatch(t: Tournament): Map<string, CalendarEntry> {
  const map = new Map<string, CalendarEntry>()
  for (const entry of buildCalendar(t)) {
    if (entry.leg === 1 && (entry.date || entry.venue)) map.set(entry.match.id, entry)
  }
  return map
}

/**
 * Calendar entries by date, earliest first. Undated legs are left out, and so
 * are byes and ties still waiting on a side: neither is a match to turn up for.
 */
export function calendarDays(
  entries: CalendarEntry[]
): { date: string; entries: CalendarEntry[] }[] {
  const days = new Map<string, CalendarEntry[]>()
  for (const entry of entries) {
    if (!entry.date || !entry.homeId || !entry.awayId) continue
    const list = days.get(entry.date)
    if (list) list.push(entry)
    else days.set(entry.date, [entry])
  }
  return [...days.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, list]) => ({ date, entries: list }))
}

/** A schedule read from storage or user input, or undefined when it is not usable. */
export function normalizeSchedule(value: unknown): FixtureSchedule | undefined {
  if (!value || typeof value !== "object") return undefined
  const raw = value as Record<string, unknown>
  if (!isIsoDate(raw.startDate)) return undefined
  const days = Number(raw.daysBetween)
  const venues = Array.isArray(raw.venues)
    ? raw.venues
        .filter((v): v is string => typeof v === "string" && !!v.trim())
        .map((v) => v.trim().slice(0, 80))
        .slice(0, 64)
    : []
  return {
    startDate: raw.startDate,
    daysBetween: Number.isFinite(days)
      ? Math.max(1, Math.min(60, Math.round(days)))
      : DEFAULT_MATCHDAY_GAP,
    ...(venues.length ? { venues } : {}),
  }
}
