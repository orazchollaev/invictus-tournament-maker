// engine/events/picking.ts
//
// Which player an event falls to: how likely each position is to score, assist or be booked.
import type { PlayerPosition } from "@/modules/players/types"
import type { Lineup, LineupSlot } from "./lineup"

/** How likely a slot is to be the one that scores, before power weighting. */
export const SCORE_WEIGHT: Record<PlayerPosition, number> = {
  GK: 0.02,
  DEF: 0.2,
  MID: 0.55,
  FWD: 1.0,
}

export const ASSIST_WEIGHT: Record<PlayerPosition, number> = {
  GK: 0.05,
  DEF: 0.35,
  MID: 1.0,
  FWD: 0.7,
}

export const CARD_WEIGHT: Record<PlayerPosition, number> = {
  GK: 0.15,
  DEF: 1.0,
  MID: 0.9,
  FWD: 0.6,
}

/** Own goals come off a defender's boot far more often than anyone else's. */
export const OWN_GOAL_WEIGHT: Record<PlayerPosition, number> = {
  GK: 0.3,
  DEF: 1.0,
  MID: 0.25,
  FWD: 0.05,
}

export const OWN_GOAL_CHANCE = 0.02

export const PENALTY_CHANCE = 0.08

export const ASSIST_CHANCE = 0.7

export const PENALTY_MISS_CHANCE = 0.05

export const YELLOW_LAMBDA = 2.2

/** Weighted pick over lineup slots. Returns null only for an empty pool. */
export function pickSlot(
  pool: Lineup,
  weights: Record<PlayerPosition, number>,
  rng: () => number,
  exclude?: LineupSlot
): LineupSlot | null {
  const candidates = pool.filter((slot) => slot !== exclude)
  if (!candidates.length) return null

  const scores = candidates.map((slot) => weights[slot.position] * (slot.power / 50))
  const total = scores.reduce((sum, s) => sum + s, 0)
  if (total <= 0) return candidates[Math.floor(rng() * candidates.length)]

  let roll = rng() * total
  for (let i = 0; i < candidates.length; i++) {
    roll -= scores[i]
    if (roll <= 0) return candidates[i]
  }
  return candidates[candidates.length - 1]
}

/** The designated taker: the strongest attacking slot still on the pitch. */
export function penaltyTaker(pool: Lineup): LineupSlot | null {
  const takers = pool.filter((s) => s.position === "FWD" || s.position === "MID")
  const candidates = takers.length ? takers : pool
  if (!candidates.length) return null
  return candidates.reduce((best, slot) => (slot.power > best.power ? slot : best))
}
