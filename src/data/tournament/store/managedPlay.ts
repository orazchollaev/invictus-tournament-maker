// data/tournament/store/managedPlay.ts
//
// Playing on around the side the user manages: its own matches are never
// simulated for it, and everyone else's catch up once it has played.
import type { Ref } from "vue"
import { getLeaguePlayoffData, isCustomFormat, isLeagueLike, type FixtureRef } from "@/domain"
import type { Tournament } from "@/domain/types/tournament"
import { hasPendingManagedFixture } from "@/domain/manager/managerFixtures"
import type { useCrudActions } from "./crud"
import type { useGroupActions } from "./groups"
import { makeWithTournament } from "./helpers"
import type { usePhasesActions } from "./phases"
import type { usePlayActions } from "./play"

export interface PlaySlices {
  crud: ReturnType<typeof useCrudActions>
  play: ReturnType<typeof usePlayActions>
  groups: ReturnType<typeof useGroupActions>
  phases: ReturnType<typeof usePhasesActions>
}

/** Whether the knockout stage has real teams in it yet, not just the
 *  empty placeholder rounds a group/league format is built with so the
 *  fixture picker can show round names before a ball is kicked. */
function bracketIsSeeded(t: Tournament): boolean {
  if (isLeagueLike(t)) return !!getLeaguePlayoffData(t)?.started
  if (t.format === "group+bracket") return !!t.groupsDone
  // A custom tournament has no top-level bracket at all — its knockouts are
  // phases, settled by the phase slice. Saying "seeded" here would send the
  // manager auto-settle into an empty `t.rounds`.
  if (isCustomFormat(t)) return false
  return true
}

export function useManagedPlay(
  working: Ref<Tournament[]>,
  { crud, play, phases }: PlaySlices,
  ensureStatsFor: (id: string) => void
) {
  const withTournament = makeWithTournament(working)

  function isManagerBlocked(tournamentId: unknown): boolean {
    if (typeof tournamentId !== "string") return false
    const t = working.value.find((x) => x.id === tournamentId)
    return !!t?.manager && hasPendingManagedFixture(t)
  }

  /**
   * After the manager plays his own fixture, whatever else shares its round
   * plays itself out too — every tier's same matchday, every group's same
   * week, the rest of the same knockout round. And once he has nothing left
   * to play in the stage he is in (season over, or his side eliminated),
   * that whole stage stops waiting on him.
   *
   * Deliberately stops at the stage boundary rather than seeding the next
   * one (group → bracket, league → playoff) itself: that seeding is a draw,
   * and the header's own Advance/Start Playoff buttons are what show it —
   * this would otherwise skip straight past that and simulate the very
   * thing the user was meant to watch happen. An already-seeded bracket has
   * no such ceremony left to skip, so playing the rest of *that* out is
   * fair game.
   */
  function syncManagerWeek(tournamentId: string, played: FixtureRef) {
    const settled = (t: Tournament) =>
      hasPendingManagedFixture(t) || crud.isTournamentFinished(tournamentId)

    withTournament(tournamentId, (t) => {
      const { phaseId } = played
      if (played.kind === "group") {
        play.simulateMatchday(tournamentId, { kind: "group", phaseId })
      } else if (played.kind === "league") {
        // No tierIdx: every division plays the same matchday.
        const { matchdayIdx } = played
        play.simulateMatchday(tournamentId, { kind: "league", phaseId, matchdayIdx })
      } else if (played.kind === "knockout") {
        const { roundIdx } = played
        play.simulateMatchday(tournamentId, { kind: "knockout", phaseId, roundIdx })
      }
      if (settled(t)) return

      // The rest of whatever phases are underway, never the next one:
      // advancing into it is the draw the header button is for. A pyramid's
      // promotion play-off is a phase as well, and its division is done by then.
      if (phaseId) {
        phases.simAllActivePhases(tournamentId)
        return
      }

      if (isLeagueLike(t)) play.simulateStage(tournamentId, { kind: "league" })
      else if (t.format === "group+bracket" && !t.groupsDone) {
        play.simulateStage(tournamentId, { kind: "group" })
      }
      if (settled(t)) return

      if (bracketIsSeeded(t)) play.simulateStage(tournamentId, { kind: "knockout" })
    })
  }

  /**
   * Once a knockout stage has just been seeded — from groups, or a league
   * playoff — whatever round is live plays itself out for everyone except
   * the manager, exactly like `syncManagerWeek` does after he plays his own
   * match. Nothing has been drawn *again* here, so unlike that seeding
   * itself this needs no ceremony of its own to preserve.
   *
   * Only a tournament that is actually being managed plays on by itself:
   * the auto-settle exists to hand the manager his next tie without making
   * him press simulate. With manager mode off, a knockout seeded but left
   * unsimulated is the user waiting on a draw ceremony — auto-playing the
   * draw here would rob them of every round before they saw it.
   */
  function settleAfterBracketSeed(tournamentId: string) {
    withTournament(tournamentId, (t) => {
      if (!t.manager) return
      if (hasPendingManagedFixture(t) || crud.isTournamentFinished(tournamentId)) return
      if (isCustomFormat(t)) phases.simAllActivePhases(tournamentId)
      else play.simulateStage(tournamentId, { kind: "knockout" })
    })
    ensureStatsFor(tournamentId)
  }

  return { isManagerBlocked, syncManagerWeek, settleAfterBracketSeed }
}
