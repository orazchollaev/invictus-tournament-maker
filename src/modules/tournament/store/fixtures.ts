// modules/tournament/store/fixtures.ts
//
// The two actions that reach past one stage: the managed side's own result,
// which the rest of its week follows, and "simulate everything".
import type { Ref } from "vue"
import {
  canStartLeaguePlayoff,
  getLeaguePlayoffData,
  isCustomFormat,
  isLeagueLike,
  seedLeaguePlayoffBracket,
  sidesOf,
  stageOfPhase,
  type FixtureRef,
  type Score,
} from "@/domain"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import { makeWithTournament } from "./helpers"
import type { PlaySlices, useManagedPlay } from "./managedPlay"

export function useFixtureActions(
  working: Ref<Tournament[]>,
  getTeams: () => Team[],
  { play, groups, phases }: PlaySlices,
  managed: ReturnType<typeof useManagedPlay>,
  ensureStatsFor: (id: string) => void
) {
  const withTournament = makeWithTournament(working)

  /**
   * A result the managed side played. Unlike `setResult` it also plays the
   * rest of that week, so everyone else has caught up by the next fixture.
   */
  function setManagedResult(tournamentId: string, fixture: FixtureRef, score: Score) {
    withTournament(tournamentId, (t) => {
      const own = t.manager?.teamId
      const isOwn = !!own && sidesOf(t, fixture).includes(own)
      play.setResult(tournamentId, fixture, score)
      if (isOwn) managed.syncManagerWeek(tournamentId, fixture)
      ensureStatsFor(tournamentId)
    })
  }

  /** One "Simulate All" plays out the whole structure, whatever it is. */
  function simulateTournament(tournamentId: string) {
    if (managed.isManagerBlocked(tournamentId)) return
    withTournament(tournamentId, (t) => {
      if (isCustomFormat(t)) {
        phases.simulateCustomTournament(tournamentId)
        return
      }

      if (isLeagueLike(t)) {
        play.simulateStage(tournamentId, { kind: "league" })
        // Finishing the divisions drew their promotion play-offs; play those out too.
        for (const phase of t.phases ?? []) {
          const stage = phase.promotionTier === undefined ? undefined : stageOfPhase(phase)
          if (stage) play.simulateStage(tournamentId, stage)
        }
        // Auto-seed the playoff bracket once the season is done (like
        // group -> bracket), then play it out.
        const data = getLeaguePlayoffData(t)
        if (data?.enabled && !data.started && canStartLeaguePlayoff(t)) {
          seedLeaguePlayoffBracket(t, getTeams(), data.seedMode)
        }
        if (t.rounds.length && getLeaguePlayoffData(t)?.started) {
          play.simulateStage(tournamentId, { kind: "knockout" })
        }
        return
      }

      if (t.format === "group+bracket") {
        play.simulateStage(tournamentId, { kind: "group" })
        // Only seed the bracket if it hasn't been seeded yet — re-seeding
        // would rebuild rounds and wipe knockout matches already played.
        if (!t.groupsDone) groups.advanceToBracket(tournamentId)
      }

      play.simulateStage(tournamentId, { kind: "knockout" })
    })
    ensureStatsFor(tournamentId)
  }

  return { setManagedResult, simulateTournament }
}
