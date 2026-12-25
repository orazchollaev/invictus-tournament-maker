import type { Ref } from "vue"
import type { FixtureRef } from "@/domain"
import type { Tournament } from "@/domain/types/tournament"
import type { FlatMatch } from "@/modules/tournament/components/fixture/types"
import { useTournamentStore } from "@/modules/tournament/store"
import { isManagedMatch } from "@/modules/tournament/utils/managerFixtures"
import { stageMatchday } from "./useFixtureRows"
import type { FixtureStage } from "./useFixtureStages"

/** The panel's props: a tournament, or one phase of one shown as a tournament. */
export interface FixturePanelScope {
  tournament: Tournament
  phaseId?: string
}

type ScoreArgs = [home: number, away: number, penHome?: number, penAway?: number]

/**
 * Entering, clearing and simulating a result from the fixtures panel. The panel
 * says which row was touched; this says which fixture that is.
 */
export function useFixtureResults(
  scope: FixturePanelScope,
  selectedStage: Ref<FixtureStage | undefined>
) {
  const store = useTournamentStore()

  /**
   * The managed team's own row goes through `setManagedResult`, which also
   * plays the rest of that week around it.
   */
  function setRow(fixture: FixtureRef, matchId: string | undefined, home: number, away: number) {
    const { tournament } = scope
    const own = !!matchId && !!tournament.manager && isManagedMatch(tournament, matchId)
    const save = own ? store.setManagedResult : store.setResult
    save(tournament.id, fixture, { home, away })
  }

  // ── League rows ──────────────────────────────────────────────────
  /** The matchday on screen, or undefined while another kind of stage is shown. */
  function matchdayRef() {
    const stage = selectedStage.value
    if (stage?.kind !== "league") return undefined
    return {
      kind: "league" as const,
      phaseId: scope.phaseId,
      tierIdx: stage.tierIdx ?? undefined,
      matchdayIdx: stage.matchdayIdx,
    }
  }

  function setLeagueRow(matchIdx: number, home: number, away: number) {
    const stage = selectedStage.value
    const matchday = matchdayRef()
    if (!matchday || stage?.kind !== "league") return
    const match = stageMatchday(scope.tournament, stage)?.matches[matchIdx]
    setRow({ ...matchday, matchIdx }, match?.id, home, away)
  }

  function clearLeagueRow(matchIdx: number) {
    const matchday = matchdayRef()
    if (matchday) store.clearResult(scope.tournament.id, { ...matchday, matchIdx })
  }

  function simLeagueRow(matchIdx: number) {
    const matchday = matchdayRef()
    if (matchday) store.simulateFixture(scope.tournament.id, { ...matchday, matchIdx })
  }

  function simMatchday() {
    const matchday = matchdayRef()
    if (matchday) store.simulateMatchday(scope.tournament.id, matchday)
  }

  // ── Group rows ───────────────────────────────────────────────────
  const groupRef = (groupIdx: number, matchIdx: number): FixtureRef => ({
    kind: "group",
    phaseId: scope.phaseId,
    groupIdx,
    matchIdx,
  })

  function setGroupRow(gi: number, mi: number, home: number, away: number) {
    const match = scope.tournament.groups?.[gi]?.matches[mi]
    setRow(groupRef(gi, mi), match?.id, home, away)
  }

  function clearGroupRow(gi: number, mi: number) {
    store.clearResult(scope.tournament.id, groupRef(gi, mi))
  }

  function simGroupRow(gi: number, mi: number) {
    store.simulateFixture(scope.tournament.id, groupRef(gi, mi))
  }

  function simGroupWeek() {
    store.simulateMatchday(scope.tournament.id, { kind: "group", phaseId: scope.phaseId })
  }

  // ── Knockout ties ────────────────────────────────────────────────
  const tieRef = (match: FlatMatch, leg: 1 | 2 = 1): FixtureRef =>
    match._isThirdPlace
      ? { kind: "third-place", phaseId: scope.phaseId, leg }
      : {
          kind: "knockout",
          phaseId: scope.phaseId,
          roundIdx: match._origRound,
          matchIdx: match._origMatch,
          leg,
        }

  function setTieLeg(match: FlatMatch, leg: 1 | 2, ...score: ScoreArgs) {
    const [home, away, penHome, penAway] = score
    store.setResult(scope.tournament.id, tieRef(match, leg), { home, away, penHome, penAway })
  }

  function setTie(match: FlatMatch, ...score: ScoreArgs) {
    setTieLeg(match, 1, ...score)
  }

  function clearTieLeg(match: FlatMatch, leg: 1 | 2) {
    store.clearResult(scope.tournament.id, tieRef(match, leg))
  }

  function clearTie(match: FlatMatch) {
    clearTieLeg(match, 1)
  }

  // A tie that is already played stays as it is: only what is left gets simulated.
  function simTie(match: FlatMatch) {
    store.simulateFixture(scope.tournament.id, tieRef(match))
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
