// domain/phases/stages.ts
//
// One way to play a fixture, wherever it is kept. A tournament holds its own
// groups, table and bracket, a pyramid holds a table per division, and a
// custom tournament holds a set of them in every phase. The rules are the same
// in all of them; what differs is which container the fixture is in and what a
// new result settles afterwards. `openStage` answers both, so nothing above it
// has to ask what kind of tournament this is.
import type { Team } from "@/domain/types/team"
import type { MatchResult, Tournament, TournamentPhase } from "@/domain/types/tournament"
import type { GroupHost, KnockoutHost, LeagueHost } from "@/domain/core/hosts"
import type { MatchEntry } from "@/domain/core/matchIterator"
import {
  clearGroupMatchResult,
  setGroupMatchResult,
  simulateAllGroups,
  simulateGroupMatch,
  simulateWeek,
} from "@/domain/formats/groups"
import {
  clearKnockoutLeg2,
  clearKnockoutResult,
  commitKnockoutResult,
  hasTieFrom,
  knockoutWinnerId,
  setKnockoutLeg2,
  setThirdPlaceLeg,
  simulateKnockoutAll,
  simulateKnockoutTie,
  simulateThirdPlaceTie,
} from "@/domain/formats/knockoutOps"
import {
  allLeagueDone,
  allTiersDone,
  clearLeagueMatchResult,
  getLeagueWinner,
  getTiersWinner,
  setLeagueMatchResult,
  simulateAllLeague,
  simulateLeagueMatch,
  simulateLeagueMatchday,
  tierHostOf,
} from "@/domain/formats/league"
import { isCustomFormat } from "@/domain/formats/kinds"
import { getLeaguePlayoffData } from "@/domain/formats/leaguePlayoff"
import { syncPromotionPlayoffs } from "@/domain/season/promotion"
import { tournamentAdjustments } from "@/domain/simulation/form"
import { customWinnerId, isPhaseLocked, refreshPhaseStatuses } from "./advance"
import { findPhase } from "./graph"
import { groupHostOf, knockoutHostOf, leagueHostOf, recalcPhase } from "./phaseHosts"

/** Whose containers are meant: a phase's, a division's, or (neither set) the tournament's own. */
interface StageOwner {
  phaseId?: string
  tierIdx?: number
}

/** A whole stage. A league stage without `tierIdx` means every division of a pyramid. */
export type StageRef = StageOwner & { kind: "group" | "league" | "knockout" }

/** One week of every group, one matchday of a table, or one round of a bracket. */
export type MatchdayRef = StageOwner &
  (
    | { kind: "group" }
    | { kind: "league"; matchdayIdx: number }
    | { kind: "knockout"; roundIdx: number }
  )

/** One fixture. Leg 1 is meant when a tie names no leg. */
export type FixtureRef = StageOwner &
  (
    | { kind: "group"; groupIdx: number; matchIdx: number }
    | { kind: "league"; matchdayIdx: number; matchIdx: number }
    | { kind: "knockout"; roundIdx: number; matchIdx: number; leg?: 1 | 2 }
    | { kind: "third-place"; leg?: 1 | 2 }
  )

/** A score as it is typed in. The kicks count only when both sides' are given. */
export type Score = Pick<MatchResult, "home" | "away" | "penHome" | "penAway">

interface Stage {
  groups?: GroupHost
  /** One table, or one per division when the whole pyramid is meant. */
  leagues: LeagueHost[]
  knockout?: KnockoutHost
  /** Brings what hangs off the changed container back in step: statuses, play-offs, the winner. */
  settle: (kind: FixtureRef["kind"], cleared: boolean) => void
}

function openPhase(t: Tournament, phaseId: string): Stage | null {
  const phase = findPhase(t, phaseId)
  // A later phase was drawn from a locked one's results; `reopenPhase` undoes that first.
  if (!phase || isPhaseLocked(t, phaseId)) return null
  return {
    groups: phase.groups && groupHostOf(phase, t),
    leagues: phase.league ? [leagueHostOf(phase, t)] : [],
    knockout: phase.rounds && knockoutHostOf(phase, t),
    settle: () => {
      recalcPhase(phase)
      refreshPhaseStatuses(t)
      // A pyramid's promotion play-off is a phase too, but its champion comes from the table.
      if (isCustomFormat(t)) t.winnerId = customWinnerId(t)
    },
  }
}

/** The table crowns the champion, unless a play-off is there to do it. */
function settleLeague(t: Tournament, teams: Team[], cleared: boolean) {
  const pyramid = !!t.tiers?.length
  if (pyramid) syncPromotionPlayoffs(t, teams)
  if (getLeaguePlayoffData(t)?.enabled) return
  if (pyramid ? allTiersDone(t) : allLeagueDone(t)) {
    t.winnerId = pyramid ? getTiersWinner(t) : getLeagueWinner(t)
  } else if (cleared) t.winnerId = null
}

function openStage(t: Tournament, { phaseId, tierIdx }: StageOwner, teams: Team[]): Stage | null {
  if (phaseId) return openPhase(t, phaseId)
  const tiers =
    tierIdx === undefined ? (t.tiers ?? []) : (t.tiers?.slice(tierIdx, tierIdx + 1) ?? [])
  return {
    groups: t.groups && t,
    leagues: t.league ? [t] : tiers.map((tier) => tierHostOf(t, tier)),
    knockout: t,
    settle: (kind, cleared) => {
      if (kind === "league") settleLeague(t, teams, cleared)
      else if (kind === "knockout") t.winnerId = knockoutWinnerId(t)
    },
  }
}

/** Records a result and settles everything that follows from it. */
export function setFixtureResult(t: Tournament, ref: FixtureRef, score: Score, teams: Team[]) {
  const stage = openStage(t, ref, teams)
  if (!stage) return
  const { groups, leagues, knockout } = stage
  const { home, away, penHome, penAway } = score
  const kicks = penHome !== undefined && penAway !== undefined ? { penHome, penAway } : {}
  const result: MatchResult = { home, away, ...kicks }

  if (ref.kind === "group") {
    if (groups) setGroupMatchResult(groups, ref.groupIdx, ref.matchIdx, home, away)
  } else if (ref.kind === "league") {
    if (leagues[0]) setLeagueMatchResult(leagues[0], ref.matchdayIdx, ref.matchIdx, home, away)
  } else if (knockout) {
    if (ref.kind === "third-place") setThirdPlaceLeg(knockout, ref.leg ?? 1, result)
    else if (ref.leg === 2) setKnockoutLeg2(knockout, ref.roundIdx, ref.matchIdx, result, teams)
    else commitKnockoutResult(knockout, ref.roundIdx, ref.matchIdx, result, teams)
  }
  stage.settle(ref.kind, false)
}

/** Back to unplayed. */
export function clearFixtureResult(t: Tournament, ref: FixtureRef, teams: Team[]) {
  const stage = openStage(t, ref, teams)
  if (!stage) return
  const { groups, leagues, knockout } = stage

  if (ref.kind === "group") {
    if (groups) clearGroupMatchResult(groups, ref.groupIdx, ref.matchIdx)
  } else if (ref.kind === "league") {
    if (leagues[0]) clearLeagueMatchResult(leagues[0], ref.matchdayIdx, ref.matchIdx)
  } else if (knockout) {
    if (ref.kind === "third-place") setThirdPlaceLeg(knockout, ref.leg ?? 1, null)
    else if (ref.leg === 2) clearKnockoutLeg2(knockout, ref.roundIdx, ref.matchIdx, teams)
    else clearKnockoutResult(knockout, ref.roundIdx, ref.matchIdx, teams)
  }
  stage.settle(ref.kind, true)
}

/** Plays one fixture. A two-legged tie plays whichever legs are left. */
export function simulateFixture(t: Tournament, ref: FixtureRef, teams: Team[]) {
  const stage = openStage(t, ref, teams)
  if (!stage) return
  const { groups, leagues, knockout } = stage

  if (ref.kind === "group") {
    if (groups) simulateGroupMatch(groups, ref.groupIdx, ref.matchIdx, teams)
  } else if (ref.kind === "league") {
    if (leagues[0]) simulateLeagueMatch(leagues[0], ref.matchdayIdx, ref.matchIdx, teams)
  } else if (knockout) {
    const form = tournamentAdjustments(t)
    if (ref.kind === "third-place") simulateThirdPlaceTie(knockout, teams, form)
    else simulateKnockoutTie(knockout, ref.roundIdx, ref.matchIdx, teams, form)
  }
  stage.settle(ref.kind, false)
}

/**
 * Plays what is left of one matchday.
 *
 * A knockout round leaves the managed side's own tie alone: this runs right
 * after the user plays one leg of it, and the other leg is theirs to play.
 */
export function simulateMatchday(t: Tournament, ref: MatchdayRef, teams: Team[]) {
  const stage = openStage(t, ref, teams)
  if (!stage) return
  const { groups, leagues, knockout } = stage

  if (ref.kind === "group") {
    if (groups) simulateWeek(groups, teams)
  } else if (ref.kind === "league") {
    for (const host of leagues) {
      if (host.league?.matchdays[ref.matchdayIdx]) {
        simulateLeagueMatchday(host, ref.matchdayIdx, teams)
      }
    }
  } else if (knockout) {
    const own = t.manager?.teamId
    knockout.rounds[ref.roundIdx]?.matches.forEach((match, matchIdx) => {
      if (own && (match.homeId === own || match.awayId === own)) return
      simulateKnockoutTie(knockout, ref.roundIdx, matchIdx, teams, tournamentAdjustments(t))
    })
  }
  stage.settle(ref.kind, false)
}

/**
 * Plays a whole stage out. A bracket stops early once a later round holds a
 * tie of the managed side's own.
 */
export function simulateStage(t: Tournament, ref: StageRef, teams: Team[]) {
  const stage = openStage(t, ref, teams)
  if (!stage) return
  const { groups, leagues, knockout } = stage

  if (ref.kind === "group") {
    if (groups) simulateAllGroups(groups, teams)
  } else if (ref.kind === "league") {
    for (const host of leagues) simulateAllLeague(host, teams)
  } else if (knockout) {
    simulateKnockoutAll(knockout, teams, {
      adjustments: () => tournamentAdjustments(t),
      stopAfterRound: (next) => hasTieFrom(knockout, next, t.manager?.teamId),
      onFinished: () => simulateThirdPlaceTie(knockout, teams, tournamentAdjustments(t)),
    })
  }
  stage.settle(ref.kind, false)
}

/** The stage a phase holds, or undefined while it has not been drawn. */
export function stageOfPhase(phase: TournamentPhase): StageRef | undefined {
  const phaseId = phase.id
  if (phase.groups) return { kind: "group", phaseId }
  if (phase.league) return { kind: "league", phaseId }
  if (phase.rounds) return { kind: "knockout", phaseId }
  return undefined
}

/** Where a match met while walking the tournament is kept, or null if it is not there any more. */
export function fixtureRefOf(t: Tournament, { source, match }: MatchEntry): FixtureRef | null {
  const { phaseId } = source
  const owner = phaseId ? findPhase(t, phaseId) : t
  if (!owner) return null
  if (source.kind === "third-place") return { kind: "third-place", phaseId, leg: source.leg }

  const indexIn = (matches?: { id: string }[]) => matches?.findIndex((m) => m.id === match.id) ?? -1
  if (source.kind === "group") {
    const { groupIdx } = source
    const matchIdx = indexIn(owner.groups?.[groupIdx]?.matches)
    return matchIdx < 0 ? null : { kind: "group", phaseId, groupIdx, matchIdx }
  }
  if (source.kind === "league") {
    const { matchdayIdx, tierIdx } = source
    const league = tierIdx === undefined ? owner.league : t.tiers?.[tierIdx]?.league
    const matchIdx = indexIn(league?.matchdays[matchdayIdx]?.matches)
    return matchIdx < 0 ? null : { kind: "league", phaseId, tierIdx, matchdayIdx, matchIdx }
  }
  const { roundIdx, leg } = source
  const matchIdx = indexIn(owner.rounds?.[roundIdx]?.matches)
  return matchIdx < 0 ? null : { kind: "knockout", phaseId, roundIdx, matchIdx, leg }
}

/** The two sides of a fixture, as stored. */
export function sidesOf(t: Tournament, ref: FixtureRef): (string | null)[] {
  const owner = ref.phaseId ? findPhase(t, ref.phaseId) : t
  const league = ref.tierIdx === undefined ? owner?.league : t.tiers?.[ref.tierIdx]?.league
  const match =
    ref.kind === "group"
      ? owner?.groups?.[ref.groupIdx]?.matches[ref.matchIdx]
      : ref.kind === "league"
        ? league?.matchdays[ref.matchdayIdx]?.matches[ref.matchIdx]
        : ref.kind === "knockout"
          ? owner?.rounds?.[ref.roundIdx]?.matches[ref.matchIdx]
          : owner?.thirdPlaceMatch
  return match ? [match.homeId, match.awayId] : []
}
