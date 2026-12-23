// engine/events/timeline.ts
//
// The events that make up a given score: goals, cards, substitutions and shootout kicks,
// each with a minute and a player.
import {
  EXTRA_TIME_MINUTES,
  REGULATION_MINUTES,
  type MatchPeriod,
  PERIOD_END,
  MAX_STOPPAGE,
  PERIOD_START,
} from "@/engine/core/periods"
import { type Side, type SideState, onPitch } from "./sideState"
import type { MatchEvent, RedCard, ShootoutKick } from "@/modules/tournament/types"
import {
  OWN_GOAL_CHANCE,
  pickSlot,
  OWN_GOAL_WEIGHT,
  PENALTY_CHANCE,
  penaltyTaker,
  SCORE_WEIGHT,
  ASSIST_CHANCE,
  ASSIST_WEIGHT,
  CARD_WEIGHT,
  YELLOW_LAMBDA,
} from "./picking"
import { type Lineup, type LineupSlot, pickForPosition, slotPower, UNKNOWN_POWER } from "./lineup"
import { RED_CHANCE } from "@/engine/simulation/discipline"
import type { PlayerPosition, Player } from "@/modules/players/types"
import { isInjuryFatigueImpactEnabled, isInjuriesEnabled } from "@/engine/simulation/simulation"
import { INJURY_CHANCE, rollInjuryDuration } from "@/engine/simulation/injuries"
import { fatigueInjuryMultiplier, averageFatigue } from "@/engine/simulation/fatigue"
import {
  type ShootoutOutcome,
  type ShootoutKickOutcome,
  reconstructShootout,
} from "@/engine/simulation/shootout"

const STOPPAGE_CHANCE = 0.08

/** Extra time is a third of a match, so it earns a third of the bookings. */
export const EXTRA_TIME_SHARE = EXTRA_TIME_MINUTES / REGULATION_MINUTES

function poisson(lambda: number, rng: () => number): number {
  const limit = Math.exp(-lambda)
  let k = 0
  let p = 1
  do {
    k++
    p *= rng()
  } while (p > limit)
  return k - 1
}

/**
 * A minute inside a period. Stoppage runs past the period's scheduled end,
 * which is why "90+3" and "120+1" both come out of the same rule.
 *
 * `allowStoppage` exists because a minute is a plain number, with no period
 * stored alongside it: 93 has to mean either "90+3" or "the third minute of
 * extra time", and it cannot mean both. So a match that goes to extra time
 * gives up its ninetieth-minute stoppage rather than its readability, and
 * every minute above 90 in such a match is unambiguously extra time.
 */
export function randomMinute(
  rng: () => number,
  period: MatchPeriod = "regulation",
  allowStoppage = true
): number {
  const end = PERIOD_END[period]
  if (allowStoppage && rng() < STOPPAGE_CHANCE) {
    return end + 1 + Math.floor(rng() * MAX_STOPPAGE[period])
  }
  const start = PERIOD_START[period]
  return start + Math.floor(rng() * (end - start + 1))
}

interface GoalsInput {
  side: Side
  goals: number
  scoring: SideState
  conceding: SideState
  period: MatchPeriod
  allowStoppage: boolean
}

/**
 * Goal events for one side, summing to exactly `goals`.
 *
 * The minute is settled before the player is, because who is available to
 * score depends on it: a man sent off in the 30th cannot be the one who
 * scores in the 70th, and neither can he put one through his own net.
 */
export function buildGoals(input: GoalsInput, rng: () => number): MatchEvent[] {
  const { side, goals, scoring, conceding, period, allowStoppage } = input
  const events: MatchEvent[] = []

  for (let i = 0; i < goals; i++) {
    const roll = rng()
    const minute = randomMinute(rng, period, allowStoppage)

    if (roll < OWN_GOAL_CHANCE) {
      const slot = pickSlot(onPitch(conceding, minute), OWN_GOAL_WEIGHT, rng)
      events.push({ minute, type: "ownGoal", side, playerId: slot?.playerId ?? null })
      continue
    }

    const attackers = onPitch(scoring, minute)

    if (roll < OWN_GOAL_CHANCE + PENALTY_CHANCE) {
      const slot = penaltyTaker(attackers)
      events.push({ minute, type: "penGoal", side, playerId: slot?.playerId ?? null })
      continue
    }

    const scorer = pickSlot(attackers, SCORE_WEIGHT, rng)
    const assister =
      rng() < ASSIST_CHANCE ? pickSlot(attackers, ASSIST_WEIGHT, rng, scorer ?? undefined) : null

    events.push({
      minute,
      type: "goal",
      side,
      playerId: scorer?.playerId ?? null,
      ...(assister ? { assistId: assister.playerId } : {}),
    })
  }

  return events
}

/**
 * Bookings for one side, and the state the rest of the match is written
 * against — every dismissal the timeline contains, with the slot it fell on.
 *
 * `forcedReds` are the dismissals the simulator already rolled and priced
 * into the scoreline (see engine/simulation/discipline.ts). When they are given, the
 * regulation red is not rolled again — replaying them here is what keeps the
 * timeline and the score describing the same match. Extra-time reds are
 * always rolled: nothing has been simulated for them to contradict.
 *
 * The reds are placed before the yellows even though they are announced
 * later in the match, because a man already sent off cannot be booked again.
 *
 * A second yellow is a red: when a booking lands on a slot that already
 * has one this match — regulation or extra time, the count is never reset
 * between them — it goes down as both, the same shirt carrying a 2Y/1R
 * line the way a real match report would, and the man comes off exactly
 * like any other dismissal for everything after it (scoring, subs, the
 * next match's discipline penalty).
 */
export function buildCards(
  side: Side,
  lineup: Lineup,
  rng: () => number,
  hasExtraTime: boolean,
  forcedReds?: RedCard[]
): { events: MatchEvent[]; state: SideState } {
  const events: MatchEvent[] = []
  const state: SideState = { lineup, dismissals: [], subs: [] }
  const mine = forcedReds?.filter((r) => r.side === side)
  const yellowedOnce = new Set<LineupSlot>()
  const isDismissed = (slot: LineupSlot) => state.dismissals.some((d) => d.slot === slot)

  const sendOff = (minute: number) => {
    const slot = pickSlot(onPitch(state, minute), CARD_WEIGHT, rng)
    events.push({ minute, type: "red", side, playerId: slot?.playerId ?? null })
    if (slot) state.dismissals.push({ slot, minute })
  }

  const book = (period: MatchPeriod, lambda: number, redChance: number | null) => {
    const allowStoppage = period === "extra" || !hasExtraTime

    if (redChance !== null && rng() < redChance) sendOff(randomMinute(rng, period, allowStoppage))

    // Drawn and sorted before any slot is picked: a second yellow is decided
    // by which card actually came first on the clock, not by which one the
    // dice happened to land on first — drawing minute and slot together, as
    // every other event in this file does, would let a yellow rolled late
    // in the draw order but early on the clock dodge a dismissal that a
    // later-clock, earlier-drawn one had already recorded.
    const yellows = poisson(lambda, rng)
    const minutes = Array.from({ length: yellows }, () =>
      randomMinute(rng, period, allowStoppage)
    ).sort((a, b) => a - b)

    for (const minute of minutes) {
      const slot = pickSlot(onPitch(state, minute), CARD_WEIGHT, rng)
      events.push({ minute, type: "yellow", side, playerId: slot?.playerId ?? null })
      if (!slot) continue

      if (yellowedOnce.has(slot)) {
        // A player already carrying a forced red (see engine/simulation/discipline.ts)
        // can still draw an early, unrelated yellow before that dismissal's
        // own minute — onPitch only rules him out from his dismissal minute
        // onward. What he cannot do is pick up a *second* dismissal: if
        // he's already off, this "second yellow" changes nothing further.
        if (!isDismissed(slot)) {
          events.push({ minute, type: "red", side, playerId: slot.playerId })
          state.dismissals.push({ slot, minute })
        }
      } else {
        yellowedOnce.add(slot)
      }
    }
  }

  // The forced reds go on first, so the bookings around them see the gap.
  for (const red of mine ?? []) sendOff(red.minute)
  book("regulation", YELLOW_LAMBDA, mine ? null : RED_CHANCE)

  // Tired legs in extra time, but a third of the time to get booked in.
  if (hasExtraTime) {
    book("extra", YELLOW_LAMBDA * EXTRA_TIME_SHARE, RED_CHANCE * EXTRA_TIME_SHARE)
  }

  return { events, state }
}

/** How likely a slot is to be the one taken off. Rarely the keeper. */
const SUB_WEIGHT: Record<PlayerPosition, number> = { GK: 0.05, DEF: 0.9, MID: 1.0, FWD: 1.0 }

const SUB_MIN_COUNT = 2

const SUB_MAX_COUNT = 5

/** Subs cluster in the second half — earlier ones are the exception, not the norm. */
const SUB_MIN_MINUTE = 46

const SUB_MAX_MINUTE = 90

/**
 * 2-5 tactical substitutions, plus an occasional injury, mutating
 * `state.subs` in place.
 *
 * Every squad member not already in the starting lineup is fair game as a
 * replacement. A specialist for the slot comes on where the bench has one,
 * and otherwise the nearest job covers it at a penalty — the same rule the
 * starting eleven is built under. Only a bench with nobody left on it at
 * all sends on an "Unknown Player", exactly as an unfilled starting slot
 * does; a real substitute is never passed over because his listed position
 * does not match the shirt going off.
 *
 * An injury is just one more substitution, rolled into the same list and
 * drawn from the same bench — the only things that set it apart are its
 * minute (any time, not just the second half) and its `injuryMatches`,
 * which is what makes it cost the player his place in matches still to
 * come. See engine/simulation/injuries.ts for how that duration is later turned into
 * an unavailable squad. Its chance scales with how tired the starting
 * eleven is on average (see engine/simulation/fatigue.ts) — a flat team-level nudge,
 * since which player it lands on is not decided until after the roll.
 *
 * Only an original starting slot can go off — never a substitute who has
 * already come on. `buildLines` produces exactly two lines per substituted
 * slot (the starter, the replacement); a substitute-of-a-substitute would
 * need a third, which nothing downstream expects. So a player already hurt
 * cannot then be tactically subbed, or vice versa — whichever is rolled
 * first claims the slot.
 */
export function buildSubstitutions(
  state: SideState,
  squad: Player[],
  rng: () => number,
  fatigueByPlayer?: Map<string, number>
): void {
  const count = SUB_MIN_COUNT + Math.floor(rng() * (SUB_MAX_COUNT - SUB_MIN_COUNT + 1))
  const startingIds = new Set(
    state.lineup.map((s) => s.playerId).filter((id): id is string => !!id)
  )
  const bench = squad.filter((p) => !startingIds.has(p.id))
  const usedBenchIds = new Set<string>()

  const planned: { minute: number; reason: "tactical" | "injury"; injuryMatches?: number }[] =
    Array.from({ length: count }, () => ({
      minute: SUB_MIN_MINUTE + Math.floor(rng() * (SUB_MAX_MINUTE - SUB_MIN_MINUTE + 1)),
      reason: "tactical" as const,
    }))

  const injuryChance =
    fatigueByPlayer && isInjuryFatigueImpactEnabled()
      ? INJURY_CHANCE * fatigueInjuryMultiplier(averageFatigue(fatigueByPlayer, startingIds))
      : INJURY_CHANCE
  if (isInjuriesEnabled() && rng() < injuryChance) {
    planned.push({
      minute: randomMinute(rng, "regulation", true),
      reason: "injury",
      injuryMatches: rollInjuryDuration(rng),
    })
  }

  planned.sort((a, b) => a.minute - b.minute)

  for (const { minute, reason, injuryMatches } of planned) {
    const dismissedByNow = new Set(
      state.dismissals.filter((d) => d.minute <= minute).map((d) => d.slot)
    )
    const outAlready = new Set(state.subs.map((s) => s.outSlot))
    const pool = state.lineup.filter((slot) => !outAlready.has(slot) && !dismissedByNow.has(slot))
    const outSlot = pickSlot(pool, SUB_WEIGHT, rng)
    if (!outSlot) continue

    const replacement = pickForPosition(bench, usedBenchIds, outSlot.position, rng, fatigueByPlayer)
    const inSlot: LineupSlot = replacement
      ? {
          playerId: replacement.id,
          position: outSlot.position,
          power: slotPower(replacement, outSlot.position),
        }
      : { playerId: null, position: outSlot.position, power: UNKNOWN_POWER }
    if (replacement) usedBenchIds.add(replacement.id)

    state.subs.push({
      outSlot,
      inSlot,
      minute,
      reason,
      ...(injuryMatches ? { injuryMatches } : {}),
    })
  }
}

/**
 * Name the takers for a shootout.
 *
 * The sequence itself comes from the engine — either the one that was
 * actually rolled (passed straight through, so the kicks on screen are the
 * kicks that decided the tie) or one rebuilt from the totals for a result
 * that predates the kick-level model or was typed in by hand.
 *
 * Only when even a rebuild is impossible — a total no legal shootout could
 * produce, which pre-v2.4.0 data can contain — does it fall back to dealing
 * five kicks a side at random. That is the old behaviour, kept for the old
 * data it belongs to.
 *
 * Kicks are taken by whoever finished the match. A player sent off during it
 * takes no part in the shootout, which is also why a side can arrive at the
 * spot with fewer than eleven takers.
 */
export function buildShootout(
  homeScored: number,
  awayScored: number,
  home: SideState,
  away: SideState,
  rng: () => number,
  rolled?: ShootoutOutcome
): ShootoutKick[] {
  const sequence: ShootoutKickOutcome[] =
    rolled?.kicks ??
    reconstructShootout(homeScored, awayScored, rng) ??
    legacySequence(homeScored, awayScored, rng)

  // Best takers first, then down the order, wrapping if it went long.
  function takers(state: SideState): (string | null)[] {
    // Every dismissal in the match counts, stoppage-time ones included.
    const ranked = [...onPitch(state, Infinity)].sort((a, b) => b.power - a.power)
    return ranked.map((slot) => slot.playerId)
  }

  const order = { home: takers(home), away: takers(away) }
  const taken = { home: 0, away: 0 }

  return sequence.map((kick, index) => {
    const pool = order[kick.side]
    const playerId = pool.length ? pool[taken[kick.side]++ % pool.length] : null
    return { order: index + 1, side: kick.side, playerId, scored: kick.scored }
  })
}

/** Five kicks a side, makes dealt at random — only for totals nothing else explains. */
function legacySequence(
  homeScored: number,
  awayScored: number,
  rng: () => number
): ShootoutKickOutcome[] {
  const rounds = Math.max(5, homeScored, awayScored)

  function outcomes(scored: number): boolean[] {
    const set = Array.from({ length: rounds }, (_, i) => i < scored)
    for (let i = set.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      ;[set[i], set[j]] = [set[j], set[i]]
    }
    return set
  }

  const home = outcomes(homeScored)
  const away = outcomes(awayScored)

  const kicks: ShootoutKickOutcome[] = []
  for (let round = 0; round < rounds; round++) {
    kicks.push({ side: "home", scored: home[round] })
    kicks.push({ side: "away", scored: away[round] })
  }
  return kicks
}
