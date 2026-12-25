// modules/tournament/store/fixtures.ts
//
// Actions that work on a tournament whatever its format is, by handing each
// part to the slice that owns it.
import type { Ref } from "vue"
import {
  canStartLeaguePlayoff,
  getLeaguePlayoffData,
  isCustomFormat,
  isLeagueLike,
  seedLeaguePlayoffBracket,
  type MatchEntry,
} from "@/domain"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import { makeWithTournament } from "./helpers"
import type { PlaySlices, useManagedPlay } from "./managedPlay"
import type { useThirdPlaceActions } from "./third-place"

export function useFixtureActions(
  working: Ref<Tournament[]>,
  getTeams: () => Team[],
  slices: PlaySlices & { thirdPlace: ReturnType<typeof useThirdPlaceActions> },
  managed: ReturnType<typeof useManagedPlay>,
  ensureStatsFor: (id: string) => void
) {
  const { bracket, groups, league, phases, thirdPlace } = slices
  const withTournament = makeWithTournament(working)

  /**
   * Commit a score for any fixture, given only the entry that names it.
   *
   * Every container has its own setter, addressed by its own coordinates —
   * group index, matchday index, round index, leg. The fixture cards each
   * know which one they are and call it directly. The manager banner does
   * not: it is handed whichever fixture is next, in whatever container that
   * happens to be, so it needs the dispatch that has never had to exist
   * before.
   */
  function setFixtureResult(
    tournamentId: string,
    entry: MatchEntry,
    home: number,
    away: number,
    penHome?: number,
    penAway?: number
  ) {
    const t = working.value.find((x) => x.id === tournamentId)
    if (!t) return
    const src = entry.source
    const id = entry.match.id
    const isOwnFixture =
      !!t.manager && (entry.homeId === t.manager.teamId || entry.awayId === t.manager.teamId)

    // A custom tournament's fixtures live inside a phase, and the source
    // carries which one — the same container coordinates, one level deeper.
    if (src.phaseId) {
      const phaseId = src.phaseId
      const phase = t.phases?.find((p) => p.id === phaseId)
      if (!phase) return
      if (src.kind === "group") {
        const idx = phase.groups?.[src.groupIdx]?.matches.findIndex((m) => m.id === id) ?? -1
        if (idx >= 0)
          phases.setPhaseGroupResult(tournamentId, phaseId, src.groupIdx, idx, home, away)
      } else if (src.kind === "league") {
        const idx =
          phase.league?.matchdays[src.matchdayIdx]?.matches.findIndex((m) => m.id === id) ?? -1
        if (idx >= 0) {
          phases.setPhaseLeagueResult(tournamentId, phaseId, src.matchdayIdx, idx, home, away)
        }
      } else if (src.kind === "third-place") {
        if (src.leg === 2) {
          phases.setPhaseThirdPlaceLeg2Result(tournamentId, phaseId, home, away, penHome, penAway)
        } else {
          phases.setPhaseThirdPlaceResult(tournamentId, phaseId, home, away, penHome, penAway)
        }
      } else {
        const idx = phase.rounds?.[src.roundIdx]?.matches.findIndex((m) => m.id === id) ?? -1
        if (idx < 0) return
        if (src.leg === 2) {
          phases.setPhaseBracketLeg2Result(
            tournamentId,
            phaseId,
            src.roundIdx,
            idx,
            home,
            away,
            penHome,
            penAway
          )
        } else {
          phases.setPhaseBracketResult(
            tournamentId,
            phaseId,
            src.roundIdx,
            idx,
            home,
            away,
            penHome,
            penAway
          )
        }
      }
      if (isOwnFixture) managed.syncManagerWeek(tournamentId, src)
      ensureStatsFor(tournamentId)
      return
    }

    if (src.kind === "group") {
      const idx = t.groups?.[src.groupIdx]?.matches.findIndex((m) => m.id === id) ?? -1
      if (idx >= 0) groups.setGroupResult(tournamentId, src.groupIdx, idx, home, away)
    } else if (src.kind === "league") {
      const played = src.tierIdx === undefined ? t.league : t.tiers?.[src.tierIdx]?.league
      const idx = played?.matchdays[src.matchdayIdx]?.matches.findIndex((m) => m.id === id) ?? -1
      if (idx < 0) return
      if (src.tierIdx === undefined) {
        league.setLeagueResult(tournamentId, src.matchdayIdx, idx, home, away)
      } else {
        league.setTierResult(tournamentId, src.tierIdx, src.matchdayIdx, idx, home, away)
      }
    } else if (src.kind === "third-place") {
      if (src.leg === 2) {
        thirdPlace.setThirdPlaceLeg2Result(tournamentId, home, away, penHome, penAway)
      } else {
        thirdPlace.setThirdPlaceResult(tournamentId, home, away, penHome, penAway)
      }
    } else {
      const idx = t.rounds[src.roundIdx]?.matches.findIndex((m) => m.id === id) ?? -1
      if (idx < 0) return
      if (src.leg === 2) {
        bracket.setLeg2Result(tournamentId, src.roundIdx, idx, home, away, penHome, penAway)
      } else {
        bracket.setResult(tournamentId, src.roundIdx, idx, home, away, penHome, penAway)
      }
    }

    if (isOwnFixture) managed.syncManagerWeek(tournamentId, src)
    ensureStatsFor(tournamentId)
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
        if (t.tiers?.length) {
          league.simAllTiers(tournamentId)
          // Finishing the divisions drew their promotion play-offs; play
          // those out too.
          for (const phase of t.phases ?? []) {
            if (phase.promotionTier !== undefined) {
              phases.simAllPhaseBracket(tournamentId, phase.id)
            }
          }
        } else {
          league.simAllLeague(tournamentId)
        }
        // Auto-seed the playoff bracket once the season is done (like
        // group -> bracket), then play it out.
        const data = getLeaguePlayoffData(t)
        if (data?.enabled && !data.started && canStartLeaguePlayoff(t)) {
          seedLeaguePlayoffBracket(t, getTeams(), data.seedMode)
        }
        if (t.rounds.length && getLeaguePlayoffData(t)?.started) {
          bracket.simulateAll(tournamentId)
        }
        return
      }

      if (t.format === "group+bracket") {
        groups.simAllGroups(tournamentId)
        // Only seed the bracket if it hasn't been seeded yet — re-seeding
        // would rebuild rounds and wipe knockout matches already played.
        if (!t.groupsDone) groups.advanceToBracket(tournamentId)
      }

      bracket.simulateAll(tournamentId)
    })
    ensureStatsFor(tournamentId)
  }

  return { setFixtureResult, simulateTournament }
}
