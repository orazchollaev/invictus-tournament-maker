// modules/tournament/store/play.ts
//
// Entering, clearing and simulating results, in any format. Each action names
// the fixture or stage it means (a phase's, a division's or the tournament's
// own); the rules are in domain/phases/stages.ts.
import type { Ref } from "vue"
import {
  clearFixtureResult,
  setFixtureResult,
  simulateFixture,
  simulateMatchday,
  simulateStage,
  type FixtureRef,
  type MatchdayRef,
  type Score,
  type StageRef,
} from "@/domain"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import { adjustedTeams, makeWithTournament } from "./helpers"

export function usePlayActions(tournaments: Ref<Tournament[]>, getTeams: () => Team[]) {
  const withTournament = makeWithTournament(tournaments)

  function setResult(tournamentId: string, fixture: FixtureRef, score: Score) {
    withTournament(tournamentId, (t) =>
      setFixtureResult(t, fixture, score, adjustedTeams(getTeams(), t))
    )
  }

  function clearResult(tournamentId: string, fixture: FixtureRef) {
    withTournament(tournamentId, (t) =>
      clearFixtureResult(t, fixture, adjustedTeams(getTeams(), t))
    )
  }

  return {
    setResult,
    clearResult,
    simulateFixture: (tournamentId: string, fixture: FixtureRef) => {
      withTournament(tournamentId, (t) => simulateFixture(t, fixture, adjustedTeams(getTeams(), t)))
    },
    simulateMatchday: (tournamentId: string, matchday: MatchdayRef) => {
      withTournament(tournamentId, (t) =>
        simulateMatchday(t, matchday, adjustedTeams(getTeams(), t))
      )
    },
    simulateStage: (tournamentId: string, stage: StageRef) => {
      withTournament(tournamentId, (t) => simulateStage(t, stage, adjustedTeams(getTeams(), t)))
    },
  }
}
