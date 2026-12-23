import type { Ref } from "vue"
import type { FlatMatch } from "@/modules/tournament/components/fixture/types"
import { useTournamentStore } from "@/modules/tournament/store"
import type { Tournament } from "@/modules/tournament/types"
import { isManagedMatch } from "@/modules/tournament/utils/managerFixtures"
import { useBracketActions } from "./useBracketActions"
import { stageMatchday, type LeagueStage } from "./useFixtureRows"
import type { FixtureStage } from "./useFixtureStages"

/** The panel's props: a tournament, or one phase of one shown as a tournament. */
export interface FixturePanelScope {
  tournament: Tournament
  phaseId?: string
}

/**
 * Entering, clearing and simulating a result from the fixtures panel.
 *
 * The same row can belong to the tournament itself, to a division of it or to
 * a phase of a custom one, and each has its own store action; this is where
 * the choice is made, so the panel only says which row was touched.
 */
export function useFixtureResults(
  scope: FixturePanelScope,
  selectedStage: Ref<FixtureStage | undefined>
) {
  const store = useTournamentStore()
  const bracket = useBracketActions(
    () => scope.tournament.id,
    () => scope.phaseId
  )

  const leagueStage = (): LeagueStage | undefined => {
    const stage = selectedStage.value
    return stage?.kind === "league" ? stage : undefined
  }

  /** Whether this row is the one the user plays as a manager. */
  const isOwnMatch = (matchId: string) =>
    !!scope.tournament.manager && isManagedMatch(scope.tournament, matchId)

  // ── League rows ──────────────────────────────────────────────────
  /**
   * The managed team's own row goes through `setFixtureResult` instead of the
   * plain per-stage setter — that's the one path that also triggers the
   * manager week-sync (see the store), so playing your own matchday also plays
   * out the rest of it, and the sibling tiers/groups on the same week.
   */
  function setLeagueRow(mi: number, home: number, away: number) {
    const stage = leagueStage()
    if (!stage) return
    const { id, tiers } = scope.tournament
    const matchday = stageMatchday(scope.tournament, stage)
    const match = matchday?.matches[mi]
    if (matchday && match && isOwnMatch(match.id)) {
      store.setFixtureResult(
        id,
        {
          homeId: match.homeId,
          awayId: match.awayId,
          result: match.result,
          source: {
            kind: "league",
            matchdayIdx: stage.matchdayIdx,
            matchdayName: matchday.name,
            ...(stage.tierIdx !== null
              ? { tierIdx: stage.tierIdx, tierName: tiers?.[stage.tierIdx]?.name }
              : {}),
          },
          match,
          isDoubleLeg: false,
        },
        home,
        away
      )
    } else if (scope.phaseId) {
      store.setPhaseLeagueResult(id, scope.phaseId, stage.matchdayIdx, mi, home, away)
    } else if (stage.tierIdx === null) {
      store.setLeagueResult(id, stage.matchdayIdx, mi, home, away)
    } else {
      store.setTierResult(id, stage.tierIdx, stage.matchdayIdx, mi, home, away)
    }
  }

  function clearLeagueRow(mi: number) {
    const stage = leagueStage()
    if (!stage) return
    const { id } = scope.tournament
    if (scope.phaseId) store.clearPhaseLeagueResult(id, scope.phaseId, stage.matchdayIdx, mi)
    else if (stage.tierIdx === null) store.clearLeagueResult(id, stage.matchdayIdx, mi)
    else store.clearTierResult(id, stage.tierIdx, stage.matchdayIdx, mi)
  }

  function simLeagueRow(mi: number) {
    const stage = leagueStage()
    if (!stage) return
    const { id } = scope.tournament
    if (scope.phaseId) store.simPhaseLeagueMatch(id, scope.phaseId, stage.matchdayIdx, mi)
    else if (stage.tierIdx === null) store.simLeagueMatch(id, stage.matchdayIdx, mi)
    else store.simTierMatch(id, stage.tierIdx, stage.matchdayIdx, mi)
  }

  function simMatchday() {
    const stage = leagueStage()
    if (!stage) return
    const { id } = scope.tournament
    if (scope.phaseId) store.simPhaseLeagueMatchday(id, scope.phaseId, stage.matchdayIdx)
    else if (stage.tierIdx === null) store.simLeagueMatchday(id, stage.matchdayIdx)
    else store.simTierMatchday(id, stage.tierIdx, stage.matchdayIdx)
  }

  // ── Group rows ───────────────────────────────────────────────────
  function setGroupRow(gi: number, mi: number, home: number, away: number) {
    const { id, groups } = scope.tournament
    const group = groups?.[gi]
    const match = group?.matches[mi]
    if (group && match && isOwnMatch(match.id)) {
      store.setFixtureResult(
        id,
        {
          homeId: match.homeId,
          awayId: match.awayId,
          result: match.result,
          source: { kind: "group", groupIdx: gi, groupName: group.name },
          match,
          isDoubleLeg: false,
        },
        home,
        away
      )
    } else if (scope.phaseId) store.setPhaseGroupResult(id, scope.phaseId, gi, mi, home, away)
    else store.setGroupResult(id, gi, mi, home, away)
  }

  function clearGroupRow(gi: number, mi: number) {
    const { id } = scope.tournament
    if (scope.phaseId) store.clearPhaseGroupResult(id, scope.phaseId, gi, mi)
    else store.clearGroupResult(id, gi, mi)
  }

  function simGroupRow(gi: number, mi: number) {
    const { id } = scope.tournament
    if (scope.phaseId) store.simPhaseGroupMatch(id, scope.phaseId, gi, mi)
    else store.simGroupMatch(id, gi, mi)
  }

  function simGroupWeek() {
    const { id } = scope.tournament
    if (scope.phaseId) store.simPhaseWeek(id, scope.phaseId)
    else store.simWeek(id)
  }

  // ── Knockout ties ────────────────────────────────────────────────
  type Score = [home: number, away: number, penHome?: number, penAway?: number]

  function setTie(match: FlatMatch, ...score: Score) {
    if (match._isThirdPlace) bracket.onSetThirdPlaceResult(...score)
    else bracket.onSetResult(match._origRound, match._origMatch, ...score)
  }

  function setTieLeg(match: FlatMatch, leg: 1 | 2, ...score: Score) {
    if (leg === 1) setTie(match, ...score)
    else if (match._isThirdPlace) bracket.onSetThirdPlaceLeg2Result(...score)
    else bracket.onSetLeg2Result(match._origRound, match._origMatch, ...score)
  }

  function clearTie(match: FlatMatch) {
    if (match._isThirdPlace) bracket.onClearThirdPlaceResult()
    else bracket.onClearResult(match._origRound, match._origMatch)
  }

  function clearTieLeg(match: FlatMatch, leg: 1 | 2) {
    if (leg === 1) clearTie(match)
    else if (match._isThirdPlace) bracket.onClearThirdPlaceLeg2Result()
    else bracket.onClearLeg2Result(match._origRound, match._origMatch)
  }

  // A tie that is already played stays as it is: the store simulates only what is left.
  function simTie(match: FlatMatch) {
    const { id } = scope.tournament
    if (match._isThirdPlace) {
      if (scope.phaseId) store.simPhaseThirdPlace(id, scope.phaseId)
      else store.simulateThirdPlace(id)
    } else if (scope.phaseId)
      store.simPhaseBracketMatch(id, scope.phaseId, match._origRound, match._origMatch)
    else store.simulateBracketMatch(id, match._origRound, match._origMatch)
  }

  return {
    setLeagueRow,
    clearLeagueRow,
    simLeagueRow,
    simMatchday,
    setGroupRow,
    clearGroupRow,
    simGroupRow,
    simGroupWeek,
    setTie,
    setTieLeg,
    clearTie,
    clearTieLeg,
    simTie,
  }
}
