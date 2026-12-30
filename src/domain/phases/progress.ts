// domain/phases/progress.ts
//
// Whether a tournament of any format is over, and taking one back to its first
// day. The draw stays: only results, and what was drawn from them, go.
import type { Team } from "@/domain/types/team"
import type { League, Match, Tournament } from "@/domain/types/tournament"
import { forEachMatch } from "@/domain/core/matchIterator"
import { recalcStandings } from "@/domain/formats/groups"
import { isCustomFormat, isLeagueLike } from "@/domain/formats/kinds"
import { settleKnockout } from "@/domain/formats/knockoutOps"
import { recalcLeagueStandings } from "@/domain/formats/league"
import { promotionPlayoffsDone } from "@/domain/season/promotion"
import { clearPhaseResults, isCustomFinished, resetPhase } from "./advance"
import { entryPhases } from "./graph"

// ─── Finished ────────────────────────────────────────────────────

/** Nothing left to play. A match still missing a side does not count as one to play. */
function isTiePlayed(match: Match): boolean {
  if (!match.homeId || !match.awayId) return true
  // A second leg that exists but has no score yet is null; a single tie has none at all.
  return !!match.result && match.leg2Result !== null
}

export function isFinished(t: Tournament): boolean {
  if (isCustomFormat(t)) return isCustomFinished(t)
  if (!t.winnerId) return false
  if (isLeagueLike(t)) {
    // The first division crowns the champion before the lower ones are done.
    const divisions = t.tiers ?? []
    const played = divisions.every((tier) =>
      tier.league.matchdays.every((md) => md.matches.every((m) => m.result !== null))
    )
    return divisions.length === 0 || (played && promotionPlayoffsDone(t))
  }
  return (
    (t.groups ?? []).every((group) => group.matches.every((m) => m.result)) &&
    t.rounds.every((round) => round.matches.every(isTiePlayed)) &&
    (!t.thirdPlaceMatch || isTiePlayed(t.thirdPlaceMatch))
  )
}

// ─── How far along ───────────────────────────────────────────────

/**
 * Matches played, out of all those drawn so far: a round waiting for its teams
 * counts, a round-one bye does not, and a two-legged tie is two matches.
 */
export function matchProgress(t: Tournament): { played: number; total: number } {
  let played = 0
  let total = 0
  forEachMatch(t, ({ homeId, awayId, result, source, match }) => {
    const isWalkover = source.kind === "knockout" && source.roundIdx === 0 && !homeId !== !awayId
    if (isWalkover) return
    total++
    if (result) played++
    // A second leg still to play is no entry of its own yet.
    if ("leg2Result" in match && match.leg2Result === null) total++
  })
  return { played, total }
}

// ─── Back to the start ───────────────────────────────────────────

export function resetTournamentResults(t: Tournament, teams: Team[]) {
  if (isCustomFormat(t)) resetPhases(t)
  else if (isLeagueLike(t) && (t.tiers?.length || t.league)) resetLeague(t)
  else resetGroupsAndBracket(t, teams)
  t.winnerId = null
}

function resetPhases(t: Tournament) {
  const [entry] = entryPhases(t.phases ?? [], t.phaseEdges ?? [])
  // Only the entry phase keeps its field: every other phase was populated from
  // results that no longer exist, so it goes back to waiting for them. Passing
  // the tournament takes a phase's direct entrants back out of its field: they
  // joined when the phase started, which is now undone.
  for (const phase of t.phases ?? []) if (phase !== entry) resetPhase(phase, t)
  // The entry phase keeps the draw it was given and only loses its results —
  // rebuilding it would redraw the groups, which no other format does here.
  if (entry) clearPhaseResults(entry)
}

/** The tournament's own scoring rules, in the order the table functions take them. */
function scoringOf(t: Tournament) {
  return [
    t.tiebreaker,
    t.winPoints ?? 3,
    t.drawPoints ?? 1,
    t.lossPoints ?? 0,
    t.teamPointAdjustments,
  ] as const
}

function resetLeague(t: Tournament) {
  const clear = (league: League) => {
    for (const matchday of league.matchdays) for (const m of matchday.matches) m.result = null
    recalcLeagueStandings(league, ...scoringOf(t))
  }
  if (t.tiers?.length) {
    for (const tier of t.tiers) clear(tier.league)
    if (t.tiers[0].playoff) t.tiers[0].playoff.started = false
    // Promotion play-offs were drawn from tables that no longer exist.
    t.phases = undefined
  } else if (t.league) {
    clear(t.league)
    if (t.leaguePlayoff) t.leaguePlayoff.started = false
  }
  t.rounds = []
}

function clearTie(match: Match) {
  match.result = null
  if (match.leg2Result !== undefined) match.leg2Result = null
}

function clearSides(match: Match) {
  match.homeId = null
  match.awayId = null
}

function resetGroupsAndBracket(t: Tournament, teams: Team[]) {
  if (t.groups) {
    for (const group of t.groups) {
      for (const m of group.matches) m.result = null
      recalcStandings(group, ...scoringOf(t))
    }
    t.groupsDone = false
  }
  t.rounds.forEach((round, r) => {
    for (const match of round.matches) {
      // A round-one bye is a walkover, not a played match: it keeps its
      // result so the bye team still advances when the bracket is replayed.
      const isBye = !match.homeId !== !match.awayId
      if (r === 0 && t.format === "bracket" && isBye) continue
      clearTie(match)
      if (r > 0 || t.format === "group+bracket") clearSides(match)
    }
  })
  if (t.thirdPlaceMatch) {
    clearTie(t.thirdPlaceMatch)
    clearSides(t.thirdPlaceMatch)
  }
  if (t.format === "bracket") settleKnockout(t, teams)
}
