// engine/simulation/liveState.ts
//
// The state of a match being played minute by minute.
import type { Formation, PlayStyle } from "@/modules/teams/types"
import type { SideState } from "@/engine/events/sideState"
import type { Player } from "@/modules/players/types"
import type { LineupSlot } from "@/engine/events/lineup"
import type { MatchEvent, RedCard } from "@/modules/tournament/types"
import type { ShootoutOutcome } from "./shootout"
import type { AggregateOffset } from "./knockout"
import type { LiveStats } from "./liveStats"

export type Side = "home" | "away"

export interface LiveTactics {
  formation: Formation
  style: PlayStyle
}

export interface LiveSide {
  teamId: string
  /**
   * The squad rating plus the coach's own, minus the starting XI's own
   * fatigue malus (see engine/simulation/fatigue.ts) — all fixed at kick-off.
   */
  basePower: number
  /** Lineup, substitutions and dismissals — the shape the report assembler wants. */
  state: SideState
  squad: Player[]
  tactics: LiveTactics
  /** His own rating, so a tactics switch keeps the manager's ability. */
  coachPower?: number
  /** The instruction the coach set out with, which the AI deviates from. */
  baseStyle: PlayStyle
  subsUsed: number
  /**
   * Mean power of the whole squad — the yardstick the eleven actually on the
   * pitch is measured against. Fixed regardless of who starts, so a lineup
   * picked weaker than the squad's average costs the side power from kickoff,
   * and a lineup picked stronger gains it; either way selecting the XI is
   * not cosmetic.
   */
  squadPower: number
  /** True for the side the user is managing: the AI leaves it alone. */
  managed: boolean
  /** Minutes the AI bench has earmarked for a change. */
  aiSubMinutes: number[]
  /** Shirts already booked this match — a second one here is a sending-off. */
  yellowedOnce: Set<LineupSlot>
  /** How tired each squad member was coming in, fixed at kick-off (see engine/simulation/fatigue.ts). */
  fatigueByPlayer?: Map<string, number>
}

/** A managed player who has to come off, waiting for the manager to say who comes on. */
export interface PendingInjury {
  side: Side
  slot: LineupSlot
  /** Matches he will miss afterwards. */
  matches: number
}

export interface LiveMatchState {
  minute: number
  home: LiveSide
  away: LiveSide
  score: { home: number; away: number }
  /** The score at 90', set only once the tie goes past it. */
  ft?: { home: number; away: number }
  events: MatchEvent[]
  reds: RedCard[]
  shootout?: ShootoutOutcome
  requiresWinner: boolean
  aggregateOffset: AggregateOffset | null
  /** True once the match is known to be going to 120. */
  extraTime: boolean
  /** This fixture's home edge, fixed at kick-off. Unset uses the app-wide setting. */
  homeAdvantage?: number
  finished: boolean
  /** Shots, possession and the rest, counted minute by minute. */
  stats: LiveStats
  /** Leave the replacement for an injured managed player to `resolveInjury`. */
  askOnInjury: boolean
  pendingInjury?: PendingInjury
  /**
   * The kind of afternoon it is, drawn once at kick-off.
   *
   * `matchLambdas` rolls a tempo factor per call. Calling it every minute
   * would average that factor away and leave every match the same texture,
   * so the roll is made once and fed back in.
   */
  tempoRoll: number
}
