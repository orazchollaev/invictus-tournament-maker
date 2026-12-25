// engine/simulation/liveMatch.ts
//
// A match played forward, a minute at a time.
//
// This exists because the match the user *manages* cannot be decided in
// advance. engine/events/generate.ts works the other way round — it is given
// a final score and reconstructs a plausible match that produced it — which
// is exactly right for a result that has already been simulated, and exactly
// wrong for one whose outcome is still open. `useLiveMatch` replays such a
// reconstruction; nothing the viewer does can change it, and nothing should.
//
// So the manager gets this instead. Every minute it re-reads the current
// eleven and the current instructions, so a substitution or a switch to
// attacking takes effect on the very next minute and never rewrites a minute
// already on screen.
//
// It stays honest with the bulk simulator by sharing the model rather than
// copying it: the goal rates come from `matchLambdas` in simulation.ts, the
// scorer/assist/card weightings and the report assembler come from
// events/generate.ts. Only the *pacing* is new.
import type { Team } from "@/modules/teams/types"
import type { Player } from "@/modules/players/types"
import type { Side, LiveTactics, LiveMatchState, LiveSide } from "./liveState"
import type {
  ManagerLineupSlot,
  MatchEvent,
  MatchResult,
  MatchStats,
} from "@/modules/tournament/types"
import { type AggregateOffset, isAggregateLevel } from "./knockout"
import { teamFormation, DEFAULT_STYLE, tacticsProfile, aiStyleFor } from "./tactics"
import { buildLineup, UNKNOWN_POWER, type LineupSlot } from "@/engine/events/lineup"
import { fatigueTeamPowerMalus } from "./fatigue"
import { resolvePower } from "@/engine/core/power"
import { planAiSubs, aiSubstitutionIfDue, resolveInjury } from "./liveSubs"
import { countMinute, createLiveStats, liveTeamStats } from "./liveStats"
import { FULL_TIME_MINUTES, REGULATION_MINUTES } from "@/engine/core/periods"
import {
  rollDiscipline,
  rollInjury,
  currentAttack,
  currentLambdas,
  goalChance,
  rollGoal,
  goalDiff,
  currentPower,
} from "./liveMinute"
import { assembleMatchStats } from "@/engine/events/generate"
import { rollShootout } from "./shootout"
import { penaltyRate } from "./simulation"

export interface CreateLiveMatchInput {
  homeTeam: Team
  awayTeam: Team
  homeSquad: Player[]
  awaySquad: Player[]
  /** The side the user manages. The other one is run by `decideAiTactics`. */
  managedSide?: Side | null
  /** The user's own instructions, overriding the club's coach for this match. */
  managedTactics?: LiveTactics | null
  /** The user's own starting XI picks, one per formation slot. */
  managedStartingXI?: ManagerLineupSlot[] | null
  /** How tired each side's players are coming in (see engine/simulation/fatigue.ts). */
  homeFatigue?: Map<string, number>
  awayFatigue?: Map<string, number>
  /**
   * Hold an injury on the managed side for the user to answer (`resolveInjury`)
   * instead of sending on the best replacement. Left unanswered, the next minute
   * makes that change itself.
   */
  askOnInjury?: boolean
  requiresWinner?: boolean
  /** Leg 2 of a tie: the first leg's score, in this match's home/away frame. */
  aggregateOffset?: AggregateOffset | null
  /** This fixture's home edge — 0 on neutral ground; unset uses the app-wide setting. */
  homeAdvantage?: number
}

export function createLiveMatch(
  input: CreateLiveMatchInput,
  rng: () => number = Math.random
): LiveMatchState {
  const managedSide = input.managedSide ?? null

  const buildSide = (
    team: Team,
    squad: Player[],
    which: Side,
    fatigueByPlayer?: Map<string, number>
  ): LiveSide => {
    const managed = managedSide === which
    const tactics: LiveTactics =
      managed && input.managedTactics
        ? { ...input.managedTactics }
        : { formation: teamFormation(team), style: team.coach?.style ?? DEFAULT_STYLE }
    const lineup = buildLineup(
      squad,
      rng,
      tactics.formation,
      managed ? (input.managedStartingXI ?? []) : [],
      managed,
      fatigueByPlayer
    )
    const startingIds = lineup.map((s) => s.playerId).filter((id): id is string => !!id)
    const fatigueMalus = fatigueByPlayer ? fatigueTeamPowerMalus(fatigueByPlayer, startingIds) : 0
    return {
      teamId: team.id,
      basePower:
        resolvePower(team) + tacticsProfile(tactics, team.coach?.power).powerBonus + fatigueMalus,
      state: { lineup, dismissals: [], subs: [] },
      squad,
      tactics,
      ...(team.coach ? { coachPower: team.coach.power } : {}),
      baseStyle: tactics.style,
      subsUsed: 0,
      squadPower: squad.length
        ? squad.reduce((sum, p) => sum + p.power, 0) / squad.length
        : UNKNOWN_POWER,
      managed,
      aiSubMinutes: managed ? [] : planAiSubs(rng),
      yellowedOnce: new Set<LineupSlot>(),
      ...(fatigueByPlayer ? { fatigueByPlayer } : {}),
    }
  }

  return {
    minute: 0,
    home: buildSide(input.homeTeam, input.homeSquad, "home", input.homeFatigue),
    away: buildSide(input.awayTeam, input.awaySquad, "away", input.awayFatigue),
    score: { home: 0, away: 0 },
    events: [],
    reds: [],
    requiresWinner: input.requiresWinner ?? false,
    aggregateOffset: input.aggregateOffset ?? null,
    extraTime: false,
    ...(input.homeAdvantage !== undefined ? { homeAdvantage: input.homeAdvantage } : {}),
    finished: false,
    tempoRoll: rng(),
    stats: createLiveStats(rng),
    askOnInjury: input.askOnInjury ?? false,
  }
}

/** The last minute this match can run to, as things currently stand. */
export function endMinute(state: LiveMatchState): number {
  return state.extraTime ? FULL_TIME_MINUTES : REGULATION_MINUTES
}

/**
 * Play the next minute.
 *
 * Returns only the events that happened in it, so the caller can hold the
 * clock on a goal without re-scanning the whole timeline. They are appended
 * to `state.events` either way.
 */
export function advanceMinute(
  state: LiveMatchState,
  rng: () => number = Math.random
): MatchEvent[] {
  if (state.finished) return []

  if (state.pendingInjury) resolveInjury(state)

  state.minute++
  const fresh: MatchEvent[] = []

  for (const which of ["home", "away"] as const) {
    if (!state[which].managed) decideAiTactics(state, which)
    fresh.push(...aiSubstitutionIfDue(state, which))
    fresh.push(...rollDiscipline(state, which, rng))
    fresh.push(...rollInjury(state, which, rng))
  }

  const rates = currentLambdas(state)
  for (const which of ["home", "away"] as const) {
    if (rng() < goalChance(rates[which])) fresh.push(...rollGoal(state, which, rng))
  }

  state.events.push(...fresh)
  countMinute(
    state.stats,
    {
      homePower: currentPower(state, "home"),
      awayPower: currentPower(state, "away"),
      attack: currentAttack(state),
      score: state.score,
      events: fresh,
    },
    rng
  )
  advanceStage(state, rng)
  // Nobody is left to ask once the whistle has gone.
  if (state.finished && state.pendingInjury) resolveInjury(state)
  return fresh
}

/** Play the rest out without stopping — the "skip" button, and how tests run a match. */
export function playToEnd(state: LiveMatchState, rng: () => number = Math.random): void {
  let guard = 0
  while (!state.finished && guard++ <= FULL_TIME_MINUTES + 1) advanceMinute(state, rng)
}

/**
 * The user (or the AI) changing how a side is set up. Takes effect from the
 * next minute — the one being played has already happened.
 */
export function setTactics(
  state: LiveMatchState,
  which: Side,
  tactics: Partial<LiveTactics>
): void {
  const side = state[which]
  side.tactics = { ...side.tactics, ...tactics }
}

/** What the bench does on its own. Never applied to the side the user manages. */
export function decideAiTactics(state: LiveMatchState, which: Side): void {
  const side = state[which]
  if (side.managed) return
  setTactics(state, which, {
    style: aiStyleFor(side.baseStyle, goalDiff(state, which), state.minute),
  })
}

/**
 * The finished article: the result to commit and the report to store.
 *
 * Nothing is rolled here that changes the outcome — the score, the timeline
 * and the shootout are all already settled. The assembler only works out what
 * they add up to, using exactly the same code a bulk-simulated match does.
 */
export function finishLiveMatch(
  state: LiveMatchState,
  rng: () => number = Math.random
): { result: MatchResult; stats: MatchStats } {
  const { score, ft, shootout, reds } = state

  const result: MatchResult = {
    home: score.home,
    away: score.away,
    ...(ft ? { ft: { ...ft } } : {}),
    ...(shootout ? { penHome: shootout.penHome, penAway: shootout.penAway } : {}),
    ...(reds.length ? { reds: reds.map((r) => ({ ...r })) } : {}),
  }

  const stats = assembleMatchStats(
    {
      home: state.home.state,
      away: state.away.state,
      homePower: state.home.basePower,
      awayPower: state.away.basePower,
      homeGoals: score.home,
      awayGoals: score.away,
      events: state.events,
      team: liveTeamStats(state.stats),
      hasExtraTime: state.extraTime,
      ...(shootout
        ? { penHome: shootout.penHome, penAway: shootout.penAway, shootoutOutcome: shootout }
        : {}),
      ...(state.home.fatigueByPlayer ? { homeFatigue: state.home.fatigueByPlayer } : {}),
      ...(state.away.fatigueByPlayer ? { awayFatigue: state.away.fatigueByPlayer } : {}),
    },
    rng
  )

  return { result, stats }
}

/**
 * Whether the whistle goes, and what happens next if it does not.
 *
 * Extra time and the shootout follow the same rule `decideKnockoutResult`
 * applies to a simulated tie — level after ninety only matters where a winner
 * is required, and on aggregate when there is a first leg to count.
 */
function advanceStage(state: LiveMatchState, rng: () => number): void {
  if (state.extraTime) {
    if (state.minute < FULL_TIME_MINUTES) return
    if (isLevel(state)) {
      state.shootout = rollShootout(
        penaltyRate(currentPower(state, "home")),
        penaltyRate(currentPower(state, "away")),
        rng
      )
    }
    state.finished = true
    return
  }

  if (state.minute < REGULATION_MINUTES) return

  if (state.requiresWinner && isLevel(state)) {
    state.ft = { ...state.score }
    state.extraTime = true
    return
  }
  state.finished = true
}

function isLevel(state: LiveMatchState): boolean {
  return isAggregateLevel(state.score.home, state.score.away, state.aggregateOffset)
}
