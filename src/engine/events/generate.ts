// engine/events/generate.ts
//
// Turns a final score into the match that produced it: who scored, who
// set it up, who was booked, what the keeper did. The score is the input,
// never the output — the generated goal events always add back up to the
// result already recorded, so nothing here can ever contradict a table.
//
// Own-goal convention (the one the scoreboards use): `side` is the side
// the goal *counts for*, so an own goal appears on the scoring team's row
// with the conceding team's player named on it. `PlayerMatchLine.side`, by
// contrast, is always the player's own team — and an own goal is never
// added to that player's `goals`.
import { type MatchOutcome, computeRating, rollPerformance } from "./rating"
import { type Side, type SideState, onPitch } from "./sideState"
import type {
  MatchEvent,
  PlayerMatchLine,
  Substitution,
  TeamMatchStats,
  MatchStats,
  RedCard,
} from "@/modules/tournament/types"
import type { LineupSlot, Lineup } from "./lineup"
import { fatigueAfterMinutes } from "@/engine/simulation/fatigue"
import type { ShootoutOutcome } from "@/engine/simulation/shootout"
import { generateTeamStats } from "./teamStats"
import {
  buildShootout,
  buildCards,
  buildSubstitutions,
  buildGoals,
  EXTRA_TIME_SHARE,
  randomMinute,
} from "./timeline"
import { REGULATION_MINUTES, EXTRA_TIME_MINUTES } from "@/engine/core/periods"
import type { Player } from "@/modules/players/types"
import { PENALTY_MISS_CHANCE, penaltyTaker } from "./picking"

function outcomeFor(goalsFor: number, goalsAgainst: number): MatchOutcome {
  if (goalsFor === goalsAgainst) return "draw"
  return goalsFor > goalsAgainst ? "win" : "loss"
}

/**
 * Aggregate a side's events into one line per slot, then rate each one.
 *
 * A slot that was substituted produces two lines instead of one — the man
 * who came off and the man who came on — each scoped to the minutes he
 * actually played, via `state.subs`. Every other slot is untouched and
 * produces exactly the one line it always has.
 */
function buildLines(
  side: Side,
  state: SideState,
  events: MatchEvent[],
  goalsFor: number,
  goalsAgainst: number,
  opponentOnTarget: number,
  matchMinutes: number,
  rng: () => number,
  fatigueByPlayer?: Map<string, number>
): PlayerMatchLine[] {
  const outcome = outcomeFor(goalsFor, goalsAgainst)
  const cleanSheet = goalsAgainst === 0
  // Shots the keeper stopped: everything on target that did not go in.
  const saves = Math.max(0, opponentOnTarget - goalsAgainst)
  // Measured against his own eleven, so a weak player in a weak side is
  // rated on his afternoon rather than on the league table.
  const lineup = state.lineup
  const squadPower = lineup.reduce((sum, slot) => sum + slot.power, 0) / lineup.length

  function lineFor(slot: LineupSlot, minutesPlayed?: number): PlayerMatchLine {
    const mine = (e: MatchEvent) => slot.playerId !== null && e.playerId === slot.playerId

    // Own goals credit the opposing side, so they are matched by player
    // rather than by side — and never counted as one of his goals.
    const goals = events.filter(
      (e) => e.side === side && (e.type === "goal" || e.type === "penGoal") && mine(e)
    ).length
    // Only a "goal" event ever carries an assist — a "sub" event reuses the
    // same field for who went off, which must never read as an assist.
    const assists = events.filter(
      (e) =>
        e.type === "goal" &&
        e.side === side &&
        slot.playerId !== null &&
        e.assistId === slot.playerId
    ).length
    const yellow = events.filter((e) => e.type === "yellow" && e.side === side && mine(e)).length
    const red = events.filter((e) => e.type === "red" && e.side === side && mine(e)).length

    const isKeeper = slot.position === "GK"
    const minutesShare = minutesPlayed !== undefined ? minutesPlayed / matchMinutes : undefined
    // The pre-match figure alone would rate a substitute's ten minutes as
    // harshly as the man he replaced's whole ninety; this adds back only
    // what he himself actually played, at his own position's pace, so the
    // penalty grows through a game rather than landing flat from kick-off.
    const fatigueBaseline = slot.playerId ? fatigueByPlayer?.get(slot.playerId) : undefined
    const fatigue =
      fatigueBaseline !== undefined
        ? fatigueAfterMinutes(fatigueBaseline, minutesPlayed ?? matchMinutes, slot.position)
        : undefined

    return {
      playerId: slot.playerId,
      side,
      position: slot.position,
      goals,
      assists,
      yellow,
      red,
      ...(isKeeper ? { saves, conceded: goalsAgainst } : {}),
      ...(slot.position === "GK" || slot.position === "DEF" ? { cleanSheet } : {}),
      ...(minutesPlayed !== undefined ? { minutesPlayed } : {}),
      rating: computeRating({
        position: slot.position,
        outcome,
        goals,
        assists,
        cleanSheet,
        performance: rollPerformance(rng),
        power: slot.power,
        squadPower,
        ...(isKeeper ? { saves, conceded: goalsAgainst } : {}),
        ...(minutesShare !== undefined ? { minutesShare } : {}),
        ...(fatigue !== undefined ? { fatigue } : {}),
      }),
    }
  }

  // One shirt can be worn by more than two men: the live manager may take off
  // a player who came on himself. Walking the chain keeps the minutes adding
  // up to the full match however long it runs.
  return lineup.flatMap((slot) => {
    const lines: PlayerMatchLine[] = []
    let current = slot
    let from = 0
    for (;;) {
      const sub = state.subs.find((s) => s.outSlot === current)
      if (!sub) {
        lines.push(lineFor(current, from === 0 ? undefined : matchMinutes - from))
        return lines
      }
      lines.push(lineFor(current, sub.minute - from))
      from = sub.minute
      current = sub.inSlot
    }
  })
}

function substitutionsFor(side: Side, state: SideState): Substitution[] {
  return state.subs.map((s) => ({
    minute: s.minute,
    side,
    outPlayerId: s.outSlot.playerId,
    inPlayerId: s.inSlot.playerId,
    position: s.outSlot.position,
    reason: s.reason,
    ...(s.injuryMatches ? { injuryMatches: s.injuryMatches } : {}),
  }))
}

export interface AssembleMatchStatsInput {
  home: SideState
  away: SideState
  homePower: number
  awayPower: number
  /** Final score, extra-time goals included. */
  homeGoals: number
  awayGoals: number
  /** The timeline as it was played. Order does not matter; it is sorted here. */
  events: MatchEvent[]
  /** True when the tie ran to 120, so minutes played are measured against it. */
  hasExtraTime?: boolean
  penHome?: number
  penAway?: number
  shootoutOutcome?: ShootoutOutcome
  /**
   * Already rolled by the caller. `generateMatchStats` needs the shot counts
   * before it builds its timeline, so it passes its own in rather than having
   * a second set rolled here.
   */
  team?: TeamMatchStats
  /** How tired each side's players are coming in (see engine/simulation/fatigue.ts). */
  homeFatigue?: Map<string, number>
  awayFatigue?: Map<string, number>
}

/**
 * Turn a finished match into the report the app stores and renders.
 *
 * The timeline is an *input*: this decides nothing about what happened, only
 * what it all adds up to — minutes played, ratings, clean sheets, the team
 * column. Two very different callers need exactly that:
 *
 *   generateMatchStats  rolls a plausible timeline for a score, then assembles.
 *   the live manager     plays a timeline out minute by minute, then assembles.
 *
 * Sharing this half is what keeps a managed match's report indistinguishable
 * from a simulated one — same ratings model, same team stats, same shape.
 */
export function assembleMatchStats(
  input: AssembleMatchStatsInput,
  rng: () => number = Math.random
): MatchStats {
  const {
    home,
    away,
    homePower,
    awayPower,
    homeGoals,
    awayGoals,
    hasExtraTime,
    penHome,
    penAway,
    shootoutOutcome,
    homeFatigue,
    awayFatigue,
  } = input

  const team = input.team ?? generateTeamStats(homePower, awayPower, homeGoals, awayGoals, rng)
  const events = [...input.events].sort((a, b) => a.minute - b.minute)

  const shootout =
    penHome !== undefined && penAway !== undefined
      ? buildShootout(penHome, penAway, home, away, rng, shootoutOutcome)
      : undefined

  const matchMinutes = hasExtraTime ? REGULATION_MINUTES + EXTRA_TIME_MINUTES : REGULATION_MINUTES

  const substitutions = [...substitutionsFor("home", home), ...substitutionsFor("away", away)].sort(
    (a, b) => a.minute - b.minute
  )

  return {
    events,
    lines: [
      ...buildLines(
        "home",
        home,
        events,
        homeGoals,
        awayGoals,
        team.onTarget[1],
        matchMinutes,
        rng,
        homeFatigue
      ),
      ...buildLines(
        "away",
        away,
        events,
        awayGoals,
        homeGoals,
        team.onTarget[0],
        matchMinutes,
        rng,
        awayFatigue
      ),
    ],
    team,
    ...(shootout ? { shootout } : {}),
    ...(substitutions.length ? { substitutions } : {}),
  }
}

export interface GenerateMatchStatsInput {
  homeLineup: Lineup
  awayLineup: Lineup
  homePower: number
  awayPower: number
  /** Final score, extra-time goals included. */
  homeGoals: number
  awayGoals: number
  /**
   * Goals scored in 91-120, already counted in `homeGoals`/`awayGoals`.
   * Present means the tie went to extra time — even at 0-0, which still
   * stretches the timeline to 120 and is worth showing.
   */
  extraTime?: { home: number; away: number }
  /** Shootout tally, when the tie needed one. */
  penHome?: number
  penAway?: number
  /** The shootout as it was actually rolled, when the caller has it. */
  shootoutOutcome?: ShootoutOutcome
  /**
   * Dismissals the simulator already priced into the score. Present means
   * "these are the reds, do not roll any of your own" — even when empty.
   */
  reds?: RedCard[]
  /**
   * Full squads, for drawing substitutes from the bench. Absent or empty
   * means every substitution comes on as another "Unknown Player" — the
   * same graceful degradation a thin starting lineup already gets.
   */
  homeSquad?: Player[]
  awaySquad?: Player[]
  /** How tired each side's players are coming in (see engine/simulation/fatigue.ts). */
  homeFatigue?: Map<string, number>
  awayFatigue?: Map<string, number>
}

export function generateMatchStats(
  input: GenerateMatchStatsInput,
  rng: () => number = Math.random
): MatchStats {
  const {
    homeLineup,
    awayLineup,
    homePower,
    awayPower,
    homeGoals,
    awayGoals,
    extraTime,
    penHome,
    penAway,
    shootoutOutcome,
    reds,
    homeSquad,
    awaySquad,
    homeFatigue,
    awayFatigue,
  } = input

  const team: TeamMatchStats = generateTeamStats(homePower, awayPower, homeGoals, awayGoals, rng)

  const hasExtraTime = extraTime !== undefined
  const regulation = {
    home: homeGoals - (extraTime?.home ?? 0),
    away: awayGoals - (extraTime?.away ?? 0),
  }

  // The cards come first: everything after them has to know who is still on
  // the pitch, so that nobody scores, assists or takes a kick after being
  // sent off. The timeline is sorted by minute at the end, so generating out
  // of chronological order costs nothing.
  const home = buildCards("home", homeLineup, rng, hasExtraTime, reds)
  const away = buildCards("away", awayLineup, rng, hasExtraTime, reds)

  // Substitutions next, so the goals/penalty logic below already sees who
  // is actually out there — a substitute can score, get carded or take a
  // penalty; the man he replaced cannot do any of those past his minute.
  buildSubstitutions(home.state, homeSquad ?? [], rng, homeFatigue)
  buildSubstitutions(away.state, awaySquad ?? [], rng, awayFatigue)

  function subEventsFor(side: Side, state: SideState): MatchEvent[] {
    return state.subs.map((s) => ({
      minute: s.minute,
      type: "sub",
      side,
      playerId: s.inSlot.playerId,
      assistId: s.outSlot.playerId,
    }))
  }
  const subEvents: MatchEvent[] = [
    ...subEventsFor("home", home.state),
    ...subEventsFor("away", away.state),
  ]

  const events: MatchEvent[] = [
    ...home.events,
    ...away.events,
    ...subEvents,
    ...buildGoals(
      {
        side: "home",
        goals: regulation.home,
        scoring: home.state,
        conceding: away.state,
        period: "regulation",
        allowStoppage: !hasExtraTime,
      },
      rng
    ),
    ...buildGoals(
      {
        side: "away",
        goals: regulation.away,
        scoring: away.state,
        conceding: home.state,
        period: "regulation",
        allowStoppage: !hasExtraTime,
      },
      rng
    ),
  ]

  if (extraTime) {
    events.push(
      ...buildGoals(
        {
          side: "home",
          goals: extraTime.home,
          scoring: home.state,
          conceding: away.state,
          period: "extra",
          allowStoppage: true,
        },
        rng
      ),
      ...buildGoals(
        {
          side: "away",
          goals: extraTime.away,
          scoring: away.state,
          conceding: home.state,
          period: "extra",
          allowStoppage: true,
        },
        rng
      )
    )
  }

  // A missed penalty changes nothing on the scoreboard, which is exactly
  // why it is worth showing — the timeline reads as a match, not a list.
  if (rng() < PENALTY_MISS_CHANCE) {
    const side: Side = rng() < 0.5 ? "home" : "away"
    const minute =
      hasExtraTime && rng() < EXTRA_TIME_SHARE
        ? randomMinute(rng, "extra")
        : randomMinute(rng, "regulation", !hasExtraTime)
    const slot = penaltyTaker(onPitch(side === "home" ? home.state : away.state, minute))
    events.push({ minute, type: "penMiss", side, playerId: slot?.playerId ?? null })
  }

  return assembleMatchStats(
    {
      home: home.state,
      away: away.state,
      homePower,
      awayPower,
      homeGoals,
      awayGoals,
      events,
      hasExtraTime,
      team,
      ...(penHome !== undefined && penAway !== undefined ? { penHome, penAway } : {}),
      ...(shootoutOutcome ? { shootoutOutcome } : {}),
      ...(homeFatigue ? { homeFatigue } : {}),
      ...(awayFatigue ? { awayFatigue } : {}),
    },
    rng
  )
}
