// engine/simulation/liveSubs.ts
//
// Substitutions in a live match, the user's and the ones the other bench makes by itself.
import type { LiveMatchState, Side } from "./liveState"
import type { Player, PlayerPosition } from "@/modules/players/types"
import { type LineupSlot, slotPower } from "@/engine/events/lineup"
import { onPitch } from "@/engine/events/sideState"
import { fatigueAfterMinutes } from "./fatigue"
import type { MatchEvent } from "@/modules/tournament/types"

/** Five, the modern allowance. Applies to both benches. */
export const MAX_SUBSTITUTIONS = 5

/** The AI bench makes its changes in this window, and only this many of them. */
const AI_SUB_MIN_MINUTE = 55

const AI_SUB_MAX_MINUTE = 85

const AI_MAX_SUBS = 3

/** Who is on the bench, in the minute being played. */
export function benchFor(state: LiveMatchState, which: Side): Player[] {
  const side = state[which]
  const used = new Set<string>()
  for (const slot of side.state.lineup) if (slot.playerId) used.add(slot.playerId)
  for (const sub of side.state.subs) if (sub.inSlot.playerId) used.add(sub.inSlot.playerId)
  return side.squad.filter((p) => !used.has(p.id))
}

/** The eleven currently out there, for the manager's own list. */
export function onPitchFor(state: LiveMatchState, which: Side): LineupSlot[] {
  return onPitch(state[which].state, state.minute)
}

/** How long the man currently wearing `slot` has actually been out there. */
function minutesOnPitch(state: LiveMatchState, which: Side, slot: LineupSlot): number {
  const sub = state[which].state.subs.find((s) => s.inSlot === slot)
  const from = sub ? sub.minute : 0
  return Math.max(0, state.minute - from)
}

/**
 * How tired the eleven out there are *right now* — the fatigue they carried
 * in (see engine/simulation/fatigue.ts), plus what this match itself has added them so
 * far. A starter who has played the whole match reads far more tired than a
 * substitute who has just come on, which the pre-match figure alone cannot
 * show: that one is fixed at kick-off and never moves, and both would
 * otherwise read identically all match long.
 *
 * Only covers whoever is actually on the pitch this minute — anyone still on
 * the bench keeps reading the fixed, pre-match figure until he comes on,
 * which is exactly what he should show before he has played a single minute
 * of this match.
 */
export function liveFatigueByPlayer(state: LiveMatchState, which: Side): Map<string, number> {
  const side = state[which]
  if (!side.fatigueByPlayer) return new Map()

  const map = new Map(side.fatigueByPlayer)
  for (const slot of onPitch(side.state, state.minute)) {
    if (!slot.playerId) continue
    const baseline = side.fatigueByPlayer.get(slot.playerId) ?? 0
    const minutes = minutesOnPitch(state, which, slot)
    map.set(slot.playerId, fatigueAfterMinutes(baseline, minutes, slot.position))
  }
  return map
}

/**
 * Make a change. Returns false when it cannot be made — no changes left, the
 * man is already off, or the replacement is not actually on the bench.
 */
export function applySubstitution(
  state: LiveMatchState,
  which: Side,
  outSlot: LineupSlot,
  inPlayer: Player,
  reason: "tactical" | "injury" = "tactical",
  injuryMatches?: number
): MatchEvent | null {
  const side = state[which]
  if (side.subsUsed >= MAX_SUBSTITUTIONS) return null
  if (!onPitch(side.state, state.minute).includes(outSlot)) return null
  if (!benchFor(state, which).some((p) => p.id === inPlayer.id)) return null

  const minute = Math.max(1, state.minute)
  const inSlot: LineupSlot = {
    playerId: inPlayer.id,
    position: outSlot.position,
    power: slotPower(inPlayer, outSlot.position),
  }
  side.state.subs.push({
    outSlot,
    inSlot,
    minute,
    reason,
    ...(injuryMatches ? { injuryMatches } : {}),
  })
  side.subsUsed++

  const event: MatchEvent = {
    minute,
    type: "sub",
    side: which,
    playerId: inSlot.playerId,
    assistId: outSlot.playerId,
  }
  // A change the user makes between minutes is its own event; one made during
  // `advanceMinute` is returned to the caller and appended with the rest.
  if (!state.events.includes(event)) state.events.push(event)
  return event
}

/**
 * Who comes on for a man in this position: a player of the same position if there
 * is one, however strong the others are, so an outfielder only goes in goal when
 * no keeper is left. `bench` must not be empty.
 */
export function bestReplacement(bench: Player[], position: PlayerPosition): Player {
  const own = bench.filter((p) => p.position === position)
  return (own.length ? own : bench).reduce((best, p) =>
    slotPower(p, position) > slotPower(best, position) ? p : best
  )
}

/**
 * Sends somebody on for the injured man the match is waiting on: the player the
 * manager chose, or the best replacement when he made no choice.
 */
export function resolveInjury(state: LiveMatchState, inPlayer?: Player): MatchEvent | null {
  const injury = state.pendingInjury
  if (!injury) return null
  const bench = benchFor(state, injury.side)
  const replacement =
    inPlayer ?? (bench.length ? bestReplacement(bench, injury.slot.position) : null)
  const event = replacement
    ? applySubstitution(state, injury.side, injury.slot, replacement, "injury", injury.matches)
    : null
  // A choice that could not be made leaves the question open.
  if (event || !inPlayer) state.pendingInjury = undefined
  return event
}

/** The AI bench, working to a plan it drew up before kick-off. */
export function aiSubstitutionIfDue(state: LiveMatchState, which: Side): MatchEvent[] {
  const side = state[which]
  if (side.managed || !side.aiSubMinutes.includes(state.minute)) return []

  const pitch = onPitch(side.state, state.minute)
  const bench = benchFor(state, which)
  if (!bench.length || !pitch.length) return []

  // Off comes the weakest man on the pitch, on comes the best replacement for
  // his position — the change a manager makes without thinking about it.
  const outSlot = pitch.reduce((worst, slot) => (slot.power < worst.power ? slot : worst))
  const inPlayer = bench.reduce((best, p) =>
    slotPower(p, outSlot.position) > slotPower(best, outSlot.position) ? p : best
  )
  if (slotPower(inPlayer, outSlot.position) <= outSlot.power) return []

  const event = applySubstitution(state, which, outSlot, inPlayer, "tactical")
  return event ? popEvent(state, event) : []
}

/**
 * Take an event back off `state.events` so the caller can return it with the
 * rest of the minute's. `applySubstitution` is public and has to record its
 * own event for a change made between minutes; inside `advanceMinute` the
 * events are collected and appended together.
 */
export function popEvent(state: LiveMatchState, event: MatchEvent): MatchEvent[] {
  const index = state.events.lastIndexOf(event)
  if (index >= 0) state.events.splice(index, 1)
  return [event]
}

export function planAiSubs(rng: () => number): number[] {
  const count = 1 + Math.floor(rng() * AI_MAX_SUBS)
  const minutes = new Set<number>()
  const span = AI_SUB_MAX_MINUTE - AI_SUB_MIN_MINUTE + 1
  for (let i = 0; i < count; i++) minutes.add(AI_SUB_MIN_MINUTE + Math.floor(rng() * span))
  return [...minutes].sort((a, b) => a - b)
}
