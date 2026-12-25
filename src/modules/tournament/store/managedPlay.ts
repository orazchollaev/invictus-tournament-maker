// modules/tournament/store/managedPlay.ts
//
// Playing on around the side the user manages: its own matches are never
// simulated for it, and everyone else's catch up once it has played.
import type { Ref } from "vue"
import { getLeaguePlayoffData, isCustomFormat, isLeagueLike, type MatchEntry } from "@/domain"
import type { Tournament } from "@/domain/types/tournament"
import { hasPendingManagedFixture } from "../utils/managerFixtures"
import type { useBracketActions } from "./bracket"
import type { useCrudActions } from "./crud"
import type { useGroupActions } from "./groups"
import { makeWithTournament } from "./helpers"
import type { useLeagueActions } from "./league"
import type { usePhasesActions } from "./phases"

export interface PlaySlices {
  crud: ReturnType<typeof useCrudActions>
  bracket: ReturnType<typeof useBracketActions>
  groups: ReturnType<typeof useGroupActions>
  league: ReturnType<typeof useLeagueActions>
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
  { crud, bracket, groups, league, phases }: PlaySlices,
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
  function syncManagerWeek(tournamentId: string, src: MatchEntry["source"]) {
    withTournament(tournamentId, (t) => {
      // Custom format: the same three cases, scoped to the phase the fixture
      // came from, and then the rest of whatever phases are already underway.
      // Never the next phase — advancing into it is the draw the user presses
      // the header button for, exactly as with group -> bracket below.
      // A multi-tier league's promotion play-off is a phase as well, and is
      // settled the same way: by the time it exists its division is done.
      if (src.phaseId) {
        const phaseId = src.phaseId
        if (src.kind === "group") {
          phases.simPhaseWeek(tournamentId, phaseId)
        } else if (src.kind === "league") {
          phases.simPhaseLeagueMatchday(tournamentId, phaseId, src.matchdayIdx)
        } else if (src.kind === "knockout") {
          phases.simPhaseRoundExceptManager(tournamentId, phaseId, src.roundIdx)
        }
        if (hasPendingManagedFixture(t) || crud.isTournamentFinished(tournamentId)) return
        phases.simAllActivePhases(tournamentId)
        return
      }

      if (src.kind === "group") {
        groups.simWeek(tournamentId)
      } else if (src.kind === "league") {
        if (src.tierIdx === undefined) {
          league.simLeagueMatchday(tournamentId, src.matchdayIdx)
        } else {
          t.tiers?.forEach((tier, ti) => {
            if (tier.league.matchdays[src.matchdayIdx]) {
              league.simTierMatchday(tournamentId, ti, src.matchdayIdx)
            }
          })
        }
      } else if (src.kind === "knockout") {
        // Not `bracket.simulateRound`: it plays out *everything* left in
        // the round, leg 2 of the manager's own tie included — which would
        // rob him of the second leg the instant the first one is saved.
        simulateRoundExceptManager(tournamentId, src.roundIdx)
      }

      if (hasPendingManagedFixture(t) || crud.isTournamentFinished(tournamentId)) return

      if (isLeagueLike(t)) {
        if (t.tiers?.length) league.simAllTiers(tournamentId)
        else league.simAllLeague(tournamentId)
      } else if (t.format === "group+bracket" && !t.groupsDone) {
        groups.simAllGroups(tournamentId)
      }

      if (hasPendingManagedFixture(t) || crud.isTournamentFinished(tournamentId)) return

      if (bracketIsSeeded(t)) bracket.simulateAll(tournamentId)
    })
  }

  /**
   * A knockout round, minus whichever tie is the manager's own — used
   * right after he plays one leg of it, so the other leg stays his to
   * play rather than being swept up with the rest of the round.
   */
  function simulateRoundExceptManager(tournamentId: string, roundIdx: number) {
    withTournament(tournamentId, (t) => {
      const teamId = t.manager?.teamId
      t.rounds[roundIdx]?.matches.forEach((match, mi) => {
        if (teamId && (match.homeId === teamId || match.awayId === teamId)) return
        bracket.simulateBracketMatch(tournamentId, roundIdx, mi)
      })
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
      else bracket.simulateAll(tournamentId)
    })
    ensureStatsFor(tournamentId)
  }

  return { isManagerBlocked, syncManagerWeek, settleAfterBracketSeed }
}
