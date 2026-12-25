import type {
  Tournament,
  Match,
  GroupMatch,
  MatchResult,
  TournamentPhase,
} from "@/domain/types/tournament"
import { topoOrder } from "@/domain/phases/graph"

/**
 * A tournament stores its matches in five containers with two different
 * record shapes. Walking all of them was hand-written in four places
 * (team history, participants table, history stats, store recalc), so
 * adding a container type meant finding and editing all four. This is
 * that walk, once.
 *
 * Knockout ties yield two entries when a second leg has been played.
 * Crucially, `homeId`/`awayId` on a leg-2 entry are already flipped to
 * match how the leg was actually played, so `result.penHome` and
 * `homeId` always refer to the same side and callers never have to
 * special-case leg 2.
 */

/**
 * Which phase of a custom tournament a match belongs to. Absent for every
 * fixed format, where there is only one of each container.
 *
 * Carried on the source rather than on the entry so that every existing
 * consumer keeps working untouched: a caller that ignores it walks a custom
 * tournament exactly as it walks any other, and one that dispatches a result
 * back (see `fixtureRefOf` in phases/stages.ts) has the coordinate it needs.
 */
export interface PhaseRef {
  phaseId?: string
  phaseName?: string
}

export type MatchSource =
  | ({ kind: "group"; groupIdx: number; groupName: string } & PhaseRef)
  | ({
      kind: "league"
      matchdayIdx: number
      matchdayName: string
      tierIdx?: number
      tierName?: string
    } & PhaseRef)
  | ({ kind: "knockout"; roundIdx: number; roundName: string; leg: 1 | 2 } & PhaseRef)
  | ({ kind: "third-place"; leg: 1 | 2 } & PhaseRef)

export interface MatchEntry {
  homeId: string | null
  awayId: string | null
  result: MatchResult | null
  source: MatchSource
  /** The underlying record, for callers that need tie-level context. */
  match: Match | GroupMatch
  /** True when this entry is one leg of a two-legged tie. */
  isDoubleLeg: boolean
}

/** A bracket slot with a missing side — a bye, not a real fixture. */
export function isBye(entry: MatchEntry) {
  return !entry.homeId || !entry.awayId
}

function tieEntries(match: Match, makeSource: (leg: 1 | 2) => MatchSource): MatchEntry[] {
  const isDoubleLeg = match.leg2Result !== undefined
  const entries: MatchEntry[] = [
    {
      homeId: match.homeId,
      awayId: match.awayId,
      result: match.result,
      source: makeSource(1),
      match,
      isDoubleLeg,
    },
  ]

  // The second leg is played with the fixture reversed.
  if (match.leg2Result) {
    entries.push({
      homeId: match.awayId,
      awayId: match.homeId,
      result: match.leg2Result,
      source: makeSource(2),
      match,
      isDoubleLeg,
    })
  }

  return entries
}

function groupEntry(match: GroupMatch, source: MatchSource): MatchEntry {
  return {
    homeId: match.homeId,
    awayId: match.awayId,
    result: match.result,
    source,
    match,
    isDoubleLeg: false,
  }
}

function phasesInPlayOrder(t: Tournament): TournamentPhase[] {
  const phases = t.phases ?? []
  if (phases.length < 2) return phases
  return topoOrder(phases, t.phaseEdges ?? []) ?? phases
}

/** Visit every match in a tournament. Order is container order, not chronological. */
export function forEachMatch(t: Tournament, visit: (entry: MatchEntry) => void) {
  t.groups?.forEach((group, groupIdx) => {
    const source: MatchSource = { kind: "group", groupIdx, groupName: group.name }
    group.matches.forEach((m) => visit(groupEntry(m, source)))
  })

  t.league?.matchdays.forEach((md, matchdayIdx) => {
    const source: MatchSource = { kind: "league", matchdayIdx, matchdayName: md.name }
    md.matches.forEach((m) => visit(groupEntry(m, source)))
  })

  t.tiers?.forEach((tier, tierIdx) => {
    tier.league.matchdays.forEach((md, matchdayIdx) => {
      const source: MatchSource = {
        kind: "league",
        matchdayIdx,
        matchdayName: md.name,
        tierIdx,
        tierName: tier.name,
      }
      md.matches.forEach((m) => visit(groupEntry(m, source)))
    })
  })

  t.rounds.forEach((round, roundIdx) => {
    round.matches.forEach((m) => {
      tieEntries(m, (leg) => ({
        kind: "knockout",
        roundIdx,
        roundName: round.name,
        leg,
      })).forEach(visit)
    })
  })

  if (t.thirdPlaceMatch) {
    tieEntries(t.thirdPlaceMatch, (leg) => ({ kind: "third-place", leg })).forEach(visit)
  }

  // A custom tournament keeps the five containers above empty and puts one set
  // of them inside each phase instead. Walking them here is what makes phase
  // fixtures visible to manager mode, team history, the participants table and
  // the stats sweep without any of them learning what a phase is.
  //
  // In the order the graph runs, not the order the phases were added in: a
  // team's last match decides its suspensions and fatigue, and a cup drawn on
  // the canvas before its qualifying league is still played after it.
  phasesInPlayOrder(t).forEach((phase) => {
    const ref = { phaseId: phase.id, phaseName: phase.name }

    phase.groups?.forEach((group, groupIdx) => {
      const source: MatchSource = { kind: "group", groupIdx, groupName: group.name, ...ref }
      group.matches.forEach((m) => visit(groupEntry(m, source)))
    })

    phase.league?.matchdays.forEach((md, matchdayIdx) => {
      const source: MatchSource = {
        kind: "league",
        matchdayIdx,
        matchdayName: md.name,
        ...ref,
      }
      md.matches.forEach((m) => visit(groupEntry(m, source)))
    })

    phase.rounds?.forEach((round, roundIdx) => {
      round.matches.forEach((m) => {
        tieEntries(m, (leg) => ({
          kind: "knockout",
          roundIdx,
          roundName: round.name,
          leg,
          ...ref,
        })).forEach(visit)
      })
    })

    if (phase.thirdPlaceMatch) {
      tieEntries(phase.thirdPlaceMatch, (leg) => ({
        kind: "third-place",
        leg,
        ...ref,
      })).forEach(visit)
    }
  })
}

/** Every match in a tournament as a flat array. */
export function allMatches(t: Tournament): MatchEntry[] {
  const out: MatchEntry[] = []
  forEachMatch(t, (e) => out.push(e))
  return out
}

/** Only real fixtures that have been played — byes and pending ties excluded. */
export function playedMatches(t: Tournament): MatchEntry[] {
  return allMatches(t).filter((e) => e.result != null && !isBye(e))
}

/** Whether any fixture has been played — `playedMatches(t).length > 0` without building the list. */
export function hasPlayedMatch(t: Tournament): boolean {
  let found = false
  forEachMatch(t, (e) => {
    if (!found && e.result != null && !isBye(e)) found = true
  })
  return found
}

/** Every played match involving `teamId`. */
export function matchesForTeam(t: Tournament, teamId: string): MatchEntry[] {
  return playedMatches(t).filter((e) => e.homeId === teamId || e.awayId === teamId)
}
