// engine/simulation/liveMinute.ts
//
// What can happen in one minute of a live match: a goal, a card, an injury.
import type { LiveMatchState, Side } from "./liveState"
import { onPitch } from "@/engine/events/sideState"
import { LINEUP_SIZE, type LineupSlot, UNKNOWN_POWER } from "@/engine/events/lineup"
import {
  isRedCardImpactEnabled,
  matchLambdas,
  isInjuriesEnabled,
  isInjuryFatigueImpactEnabled,
} from "./simulation"
import { RED_IN_MATCH_POWER_COST, RED_CHANCE } from "./discipline"
import { lambdaMultipliers, tacticsProfile } from "./tactics"
import { matchupPower } from "./matchup"
import type { MatchEvent } from "@/modules/tournament/types"
import {
  OWN_GOAL_CHANCE,
  pickSlot,
  OWN_GOAL_WEIGHT,
  PENALTY_CHANCE,
  penaltyTaker,
  SCORE_WEIGHT,
  ASSIST_CHANCE,
  ASSIST_WEIGHT,
  YELLOW_LAMBDA,
  CARD_WEIGHT,
  PENALTY_MISS_CHANCE,
} from "@/engine/events/picking"
import { REGULATION_MINUTES } from "@/engine/core/periods"
import { averageFatigue, fatigueInjuryMultiplier } from "./fatigue"
import {
  MAX_SUBSTITUTIONS,
  liveFatigueByPlayer,
  benchFor,
  applySubstitution,
  bestReplacement,
  popEvent,
} from "./liveSubs"
import { INJURY_CHANCE, rollInjuryDuration } from "./injuries"

/** How much of a swing the eleven on the pitch is worth, against the eleven that started. */
const LINEUP_DELTA_WEIGHT = 0.5

const MAX_LINEUP_DELTA = 15

/** Earliest minute a dismissal is rolled for, matching engine/simulation/discipline.ts. */
const RED_MIN_MINUTE = 15

// ─── Internals ───────────────────────────────────────────────────

/**
 * What each side is worth right now.
 *
 * Four parts: the rating it started with, what the eleven currently on the
 * pitch is worth against the squad's own average, how its tactics suit it
 * against the other side's, and the cost of being a man short. A weaker-than-average lineup therefore plays below the side's
 * rating, and a stronger one above it — a red card hurts less for a weak
 * player than a good one, since the man-down cost is flat but the mean it
 * is applied to goes up.
 */
export function currentPower(state: LiveMatchState, which: Side): number {
  const side = state[which]
  const pitch = onPitch(side.state, state.minute)
  const delta = clamp(
    (meanPower(pitch) - side.squadPower) * LINEUP_DELTA_WEIGHT,
    -MAX_LINEUP_DELTA,
    MAX_LINEUP_DELTA
  )
  const opponent = state[which === "home" ? "away" : "home"]
  const matchup =
    side.managed || opponent.managed ? matchupPower(side.tactics, opponent.tactics) : 0
  const missing = Math.max(0, LINEUP_SIZE - pitch.length)
  const manDown = isRedCardImpactEnabled() ? missing * RED_IN_MATCH_POWER_COST : 0
  return Math.max(1, side.basePower + delta + matchup / 2 - manDown)
}

/** How much each side's attack is scaled by the tactics being played right now. */
export function currentAttack(state: LiveMatchState): { home: number; away: number } {
  return lambdaMultipliers(
    tacticsProfile(state.home.tactics, state.home.coachPower),
    tacticsProfile(state.away.tactics, state.away.coachPower)
  )
}

/** One minute's worth of goal rate for each side, at the current settings. */
export function currentLambdas(state: LiveMatchState): { home: number; away: number } {
  const { home, away } = matchLambdas(currentPower(state, "home"), currentPower(state, "away"), {
    tactics: {
      home: tacticsProfile(state.home.tactics, state.home.coachPower),
      away: tacticsProfile(state.away.tactics, state.away.coachPower),
    },
    minutes: 1,
    rng: () => state.tempoRoll,
    homeAdvantage: state.homeAdvantage,
  })
  return { home: Math.max(0, home), away: Math.max(0, away) }
}

/** A rate of `lambda` goals in this minute, as the chance of at least one. */
export function goalChance(lambda: number): number {
  return 1 - Math.exp(-lambda)
}

export function rollGoal(state: LiveMatchState, which: Side, rng: () => number): MatchEvent[] {
  const minute = state.minute
  const scoring = state[which].state
  const conceding = state[which === "home" ? "away" : "home"].state

  state.score[which]++

  if (rng() < OWN_GOAL_CHANCE) {
    const slot = pickSlot(onPitch(conceding, minute), OWN_GOAL_WEIGHT, rng)
    return [{ minute, type: "ownGoal", side: which, playerId: slot?.playerId ?? null }]
  }

  const pitch = onPitch(scoring, minute)
  if (rng() < PENALTY_CHANCE) {
    const slot = penaltyTaker(pitch)
    return [{ minute, type: "penGoal", side: which, playerId: slot?.playerId ?? null }]
  }

  const scorer = pickSlot(pitch, SCORE_WEIGHT, rng)
  const assist =
    rng() < ASSIST_CHANCE ? pickSlot(pitch, ASSIST_WEIGHT, rng, scorer ?? undefined) : null
  return [
    {
      minute,
      type: "goal",
      side: which,
      playerId: scorer?.playerId ?? null,
      ...(assist ? { assistId: assist.playerId } : {}),
    },
  ]
}

/** Bookings and sendings-off, at the per-match rates spread over ninety minutes. */
export function rollDiscipline(
  state: LiveMatchState,
  which: Side,
  rng: () => number
): MatchEvent[] {
  const minute = state.minute
  const events: MatchEvent[] = []
  const side = state[which]
  let pitch = onPitch(side.state, minute)
  if (!pitch.length) return events

  const sendOff = (slot: LineupSlot) => {
    side.state.dismissals.push({ slot, minute })
    state.reds.push({ side: which, minute })
    events.push({ minute, type: "red", side: which, playerId: slot.playerId })
    // Off the pitch for anything else rolled this same minute too.
    pitch = onPitch(side.state, minute)
  }

  if (rng() < YELLOW_LAMBDA / REGULATION_MINUTES) {
    const slot = pickSlot(pitch, CARD_WEIGHT, rng)
    events.push({ minute, type: "yellow", side: which, playerId: slot?.playerId ?? null })
    if (slot) {
      // A second yellow this match is a red — same shirt, same minute,
      // straight down the tunnel, exactly as engine/events/generate.ts
      // replays it for a rolled result.
      if (side.yellowedOnce.has(slot)) sendOff(slot)
      else side.yellowedOnce.add(slot)
    }
  }

  // A red is rolled at the same rate the bulk simulator uses, and costs the
  // side the same power — the difference is only that here it is felt from
  // the next minute rather than priced in before kick-off.
  if (
    pitch.length &&
    minute >= RED_MIN_MINUTE &&
    minute <= REGULATION_MINUTES &&
    rng() < RED_CHANCE / REGULATION_MINUTES
  ) {
    const slot = pickSlot(pitch, CARD_WEIGHT, rng)
    if (slot) sendOff(slot)
  }

  // A penalty that goes begging: nothing on the scoreboard, but it is the
  // kind of minute a match is remembered for.
  if (pitch.length && rng() < PENALTY_MISS_CHANCE / REGULATION_MINUTES) {
    const slot = penaltyTaker(pitch)
    events.push({ minute, type: "penMiss", side: which, playerId: slot?.playerId ?? null })
  }

  return events
}

/**
 * A player hurt badly enough to come off, when injuries are switched on.
 *
 * The chance is scaled by the pitch's own average fatigue before anyone is
 * picked — the same team-level nudge `buildSubstitutions` applies to the
 * bulk simulator's injury roll, and it keeps this roll's rng call in the
 * same place it always was: a side with nobody unusually tired sees no
 * change at all.
 *
 * Reads `liveFatigueByPlayer` rather than the fixed pre-match figure, so the
 * risk actually climbs as the match wears on a player, not just as a
 * function of how tired he already was walking in.
 */
export function rollInjury(state: LiveMatchState, which: Side, rng: () => number): MatchEvent[] {
  if (!isInjuriesEnabled()) return []

  const side = state[which]
  const pitch = onPitch(side.state, state.minute)
  const fatigue = side.fatigueByPlayer
    ? averageFatigue(
        liveFatigueByPlayer(state, which),
        pitch.map((s) => s.playerId).filter((id): id is string => !!id)
      )
    : 0
  const chance = isInjuryFatigueImpactEnabled()
    ? INJURY_CHANCE * fatigueInjuryMultiplier(fatigue)
    : INJURY_CHANCE
  if (rng() >= chance / REGULATION_MINUTES) return []

  const slot = pickSlot(pitch, CARD_WEIGHT, rng)
  const bench = benchFor(state, which)
  if (!slot || !bench.length || side.subsUsed >= MAX_SUBSTITUTIONS) return []

  const matches = rollInjuryDuration(rng)
  if (side.managed && state.askOnInjury) {
    state.pendingInjury = { side: which, slot, matches }
    return []
  }
  const replacement = bestReplacement(bench, slot.position)
  const event = applySubstitution(state, which, slot, replacement, "injury", matches)
  return event ? popEvent(state, event) : []
}

export function goalDiff(state: LiveMatchState, which: Side): number {
  return which === "home"
    ? state.score.home - state.score.away
    : state.score.away - state.score.home
}

function meanPower(slots: LineupSlot[]): number {
  if (!slots.length) return UNKNOWN_POWER
  return slots.reduce((sum, slot) => sum + slot.power, 0) / slots.length
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}
