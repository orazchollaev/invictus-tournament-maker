// engine/formats/swiss.ts
//
// Swiss league phase (the post-2024 Champions League "league phase"):
// one shared table, but each team faces only `opponentCount` of the field,
// drawn once up front from power-ranked pots.
//
// The fixture is stored in the ordinary `League` container, so every league
// helper downstream — standings, tiebreakers, result entry, simulation,
// `leaguePlayoff` seeding, match iteration, history — works unchanged.
//
// Pairing is built analytically rather than by trial and error:
//   • within a pot   → a q-regular circulant graph
//   • between pots   → q rotated perfect matchings (bipartite q-regular)
// Both are always constructible once `validateSwissConfig` passes, so the
// draw can never fail or hang. Randomness comes from shuffling the team order
// inside each pot and from picking the rotation offsets.
import type {
  GroupStanding,
  SwissConfig,
  LegMode,
  DrawType,
  League,
  LeaguePlayoffSeedMode,
  KnockoutStage,
  Tiebreaker,
  Tournament,
} from "@/modules/tournament/types"
import type { Team } from "@/modules/teams/types"
import { legModeToCount } from "@/engine/core/legs"
import {
  clampSwissOpponentCount,
  buildSwissPots,
  buildSwissSchedule,
  buildPairingsAnalytically,
} from "./swissPairing"
import { makeRng, randomSeed, uid } from "@/engine/core/utils"
import { packSwissRounds, assignHomeAway, buildSwissMatchdays } from "./swissFixture"

// ─── League assembly ─────────────────────────────────────────────

function zeroStandings(teamIds: string[]): GroupStanding[] {
  return teamIds.map((teamId) => ({
    teamId,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    gd: 0,
    pts: 0,
  }))
}

export interface SwissDrawInput extends SwissConfig {
  legMode: LegMode
  drawType?: DrawType
}

/**
 * Builds the whole Swiss league phase from a config. Falls back to a single
 * pot if the pot-constrained draw is not satisfiable, so a stale or hand-edited
 * config can still produce a playable tournament rather than an empty one.
 */
export function buildSwissLeague(teams: Team[], cfg: SwissDrawInput): League {
  const teamIds = teams.map((t) => t.id)
  const legMode = cfg.legMode
  const legs = legModeToCount(legMode)
  const empty: League = { matchdays: [], standings: zeroStandings(teamIds), legMode }
  const opponents = clampSwissOpponentCount(teamIds.length, cfg.opponentCount)
  if (teamIds.length < 2 || opponents < 1) return empty

  const rng = makeRng(cfg.seed)
  // "random" draw means one big pot; pots are what the "seeded" draw adds.
  const potCount = cfg.drawType === "random" ? 1 : Math.max(1, cfg.potCount)
  const pots = buildSwissPots(teams, potCount).map((p) => p.teamIds)

  // A pot config that cannot be satisfied (usually because the roster changed
  // after the draw was set up) degrades to a single pot rather than failing.
  const rounds =
    buildSwissSchedule(pots, opponents, rng) ??
    buildSwissSchedule([teamIds], opponents, makeRng(cfg.seed)) ??
    packSwissRounds(buildPairingsAnalytically([teamIds], opponents, rng), teamIds.length)
  if (!rounds.length) return empty

  // Orient the whole fixture at once — home/away balance is a property of the
  // full edge set, not of any one round — then put the rounds back together.
  const directed = assignHomeAway(rounds.flat(), cfg.balanceHomeAway, rng)
  let cursor = 0
  const directedRounds = rounds.map((round) => round.map(() => directed[cursor++]))

  return {
    matchdays: buildSwissMatchdays(directedRounds, legs),
    standings: zeroStandings(teamIds),
    legMode,
  }
}

export interface CreateSwissOptions {
  opponentCount: number
  potCount: number
  balanceHomeAway: boolean
  legMode?: LegMode
  drawType?: DrawType
  seed?: number
  playoffEnabled?: boolean
  playoffQualifierCount?: number
  playoffSeedMode?: LeaguePlayoffSeedMode
  knockoutLegMode?: LegMode
  finalLegMode?: LegMode
  roundLegModes?: Partial<Record<KnockoutStage, LegMode>>
  /** The playoff bracket is a double-elimination one. */
  doubleElim?: boolean
  tiebreaker?: Tiebreaker
  winPoints?: number
  drawPoints?: number
  lossPoints?: number
}

export function createSwissTournament(
  name: string,
  teams: Team[],
  season = 1,
  opts: CreateSwissOptions
): Tournament {
  const teamIds = teams.map((t) => t.id)
  const swiss: SwissConfig = {
    opponentCount: opts.opponentCount,
    potCount: Math.max(1, opts.potCount),
    balanceHomeAway: opts.balanceHomeAway,
    seed: opts.seed ?? randomSeed(),
  }
  const drawType: DrawType = opts.drawType ?? "seeded"
  const league = buildSwissLeague(teams, { ...swiss, legMode: opts.legMode ?? "single", drawType })

  return {
    id: uid(),
    name,
    season,
    format: "swiss",
    teamIds,
    league,
    swiss,
    drawType,
    leaguePlayoff: {
      enabled: opts.playoffEnabled ?? true,
      qualifierCount: Math.max(2, Math.min(opts.playoffQualifierCount ?? 8, teamIds.length)),
      seedMode: opts.playoffSeedMode ?? "seeded",
      started: false,
    },
    knockoutLegMode: opts.knockoutLegMode ?? "single",
    finalLegMode: opts.finalLegMode ?? "single",
    roundLegModes: opts.roundLegModes,
    ...(opts.doubleElim ? { doubleElim: true } : {}),
    tiebreaker: opts.tiebreaker,
    winPoints: opts.winPoints,
    drawPoints: opts.drawPoints,
    lossPoints: opts.lossPoints,
    rounds: [],
    winnerId: null,
    createdAt: Date.now(),
  }
}
