// A one-off match between two teams, outside any tournament.
//
// It goes through exactly the same engine as a fixture — the score from
// simulateMatch (or the full knockout rule when a winner is wanted), the
// report from generateMatchStats — so a friendly plays like any other match.
// Nothing here is persisted: a friendly never counts towards history,
// head-to-head, form, fatigue or injuries. Squads start fresh every time.
import {
  buildLineup,
  decideKnockoutResult,
  generateMatchStats,
  resolvePower,
  simulateMatch,
  teamFormation,
  type KnockoutDecision,
} from "@/engine"
import type { Player } from "@/modules/players/types"
import type { Team } from "@/modules/teams/types"
import type { MatchResult, MatchStats } from "@/modules/tournament/types"

export interface FriendlyOptions {
  /** Draws go to extra time, then penalties. */
  requiresWinner: boolean
  /** No home edge for the first team. */
  neutral: boolean
}

export interface FriendlyMatch {
  id: string
  homeId: string
  awayId: string
  /** Carries its report unpacked — it is never stored, so never packed. */
  result: MatchResult & { stats: MatchStats }
}

let seq = 0

export function playFriendly(
  home: Team,
  away: Team,
  squads: { home: Player[]; away: Player[] },
  options: FriendlyOptions,
  rng: () => number = Math.random
): FriendlyMatch {
  const fixture = { id: `friendly-${++seq}`, homeId: home.id, awayId: away.id, result: null }
  const teams = [home, away]
  const homeAdvantage = options.neutral ? 0 : undefined

  const decision: KnockoutDecision = options.requiresWinner
    ? decideKnockoutResult(fixture, teams, { homeAdvantage })
    : { result: simulateMatch(fixture, teams, undefined, homeAdvantage) }
  const { result } = decision

  const stats = generateMatchStats(
    {
      homeLineup: buildLineup(squads.home, rng, teamFormation(home)),
      awayLineup: buildLineup(squads.away, rng, teamFormation(away)),
      homePower: resolvePower(home),
      awayPower: resolvePower(away),
      homeGoals: result.home,
      awayGoals: result.away,
      ...(decision.extraTimeGoals ? { extraTime: decision.extraTimeGoals } : {}),
      ...(result.penHome !== undefined && result.penAway !== undefined
        ? { penHome: result.penHome, penAway: result.penAway }
        : {}),
      ...(decision.shootout ? { shootoutOutcome: decision.shootout } : {}),
      ...(result.reds ? { reds: result.reds } : {}),
      homeSquad: squads.home,
      awaySquad: squads.away,
    },
    rng
  )

  return {
    id: fixture.id,
    homeId: home.id,
    awayId: away.id,
    result: { ...result, stats },
  }
}
