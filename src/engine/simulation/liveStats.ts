// engine/simulation/liveStats.ts
//
// The comparison bars of a live match, counted up as it is played.
//
// The bulk simulator knows the final score before it needs the shots, so it rolls
// both sides' totals once (events/teamStats.ts). A live match does not: every
// minute adds what happened in it and nothing is ever taken back, which is what
// lets the bars on screen and the final report be the same numbers. The rates are
// set so that a finished match averages what the bulk generator gives.
import type { MatchEvent, TeamMatchStats } from "@/modules/tournament/types"
import { REGULATION_MINUTES } from "@/engine/core/periods"
import { MAX_POSSESSION, MIN_POSSESSION, dominanceOf } from "@/engine/events/teamStats"
import type { Side } from "./liveState"

type Pair = [number, number]

export interface LiveStats {
  minutes: number
  /** Sum of the home side's share of the ball, one entry per minute played. */
  possession: number
  shots: Pair
  onTarget: Pair
  corners: Pair
  fouls: Pair
  xg: Pair
  bigChances: Pair
  offsides: Pair
  /** How much each side creates this afternoon, drawn once at kick-off. */
  openness: Pair
}

/** Chance of an afternoon where a side barely threatens, as in the bulk generator. */
const QUIET_CHANCE = 0.12
const QUIET_OPENNESS = 0.05

const GOAL_EVENTS = new Set<MatchEvent["type"]>(["goal", "penGoal", "ownGoal"])

function rollOpenness(rng: () => number): number {
  return rng() < QUIET_CHANCE ? QUIET_OPENNESS : 0.75 + rng() * 0.5
}

export function createLiveStats(rng: () => number): LiveStats {
  return {
    minutes: 0,
    possession: 0,
    shots: [0, 0],
    onTarget: [0, 0],
    corners: [0, 0],
    fouls: [0, 0],
    xg: [0, 0],
    bigChances: [0, 0],
    offsides: [0, 0],
    openness: [rollOpenness(rng), rollOpenness(rng)],
  }
}

export interface LiveStatsMinute {
  homePower: number
  awayPower: number
  /** How much the tactics scale each side's attack right now. */
  attack: { home: number; away: number }
  score: { home: number; away: number }
  /** What happened in this minute. */
  events: MatchEvent[]
}

/** Adds one played minute to the tally. */
export function countMinute(stats: LiveStats, minute: LiveStatsMinute, rng: () => number): void {
  const dominance = dominanceOf(minute.homePower, minute.awayPower)
  const scoreEdge = Math.tanh((minute.score.home - minute.score.away) / 2.5)
  const share = Math.max(
    MIN_POSSESSION,
    Math.min(MAX_POSSESSION, 50 + dominance * 29 + scoreEdge * 7 + (rng() - 0.5) * 30)
  )
  stats.minutes++
  stats.possession += share

  const sides: Side[] = ["home", "away"]
  sides.forEach((side, i) => {
    const ball = (i === 0 ? share : 100 - share) / 100
    const edge = Math.max(0, i === 0 ? dominance : -dominance)
    const happens = (perMatch: number) => rng() < perMatch / REGULATION_MINUTES
    const shotXg = () => 0.09 + edge * 0.05 + rng() * 0.06

    for (const event of minute.events) {
      if (event.side !== side) continue
      if (GOAL_EVENTS.has(event.type)) {
        stats.shots[i]++
        stats.onTarget[i]++
        stats.bigChances[i]++
        stats.xg[i] += shotXg()
      } else if (event.type === "penMiss") {
        stats.shots[i]++
        stats.bigChances[i]++
        stats.xg[i] += shotXg()
      }
    }

    if (happens((2 + ball * 22) * stats.openness[i] * minute.attack[side])) {
      stats.shots[i]++
      if (rng() < 0.25 + edge * 0.14) {
        stats.onTarget[i]++
        stats.xg[i] += shotXg()
        if (rng() < 0.12 + edge * 0.1) stats.bigChances[i]++
      } else {
        stats.xg[i] += 0.02
      }
    }
    if (happens(1 + ball * 12)) stats.corners[i]++
    if (happens(8 + (1 - ball) * 12)) stats.fouls[i]++
    if (happens(2 + edge * 2)) stats.offsides[i]++
  })
}

/** The tally in the shape the match report and the comparison bars read. */
export function liveTeamStats(stats: LiveStats): TeamMatchStats {
  const oneDecimal = (n: number) => Math.round(n * 10) / 10
  return {
    possession: stats.minutes ? Math.round(stats.possession / stats.minutes) : 50,
    shots: [...stats.shots],
    onTarget: [...stats.onTarget],
    corners: [...stats.corners],
    fouls: [...stats.fouls],
    xg: [oneDecimal(stats.xg[0]), oneDecimal(stats.xg[1])],
    bigChances: [...stats.bigChances],
    offsides: [...stats.offsides],
  }
}
