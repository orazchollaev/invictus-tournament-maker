// engine/simulation/matchup.ts
//
// How one side's tactics suit it against the other's.
//
// Two circles, each choice beating one and losing to one, so there is no setup that
// is best against everybody: what to play depends on who is on the other bench.
//
//   shape   a front three beats a packed midfield, a packed midfield beats a
//           compact block, a compact block beats a front three
//   style   attacking beats balanced, balanced beats defensive, defensive beats
//           attacking
//
// Only the match the user manages is played with this; the bulk simulator is not,
// so results between two sides nobody manages are what they always were.
import type { Formation, PlayStyle } from "@/modules/teams/types"
import type { LiveTactics } from "./liveState"

export type ShapeFamily = "frontThree" | "midfield" | "compact"

export const SHAPE_FAMILY: Record<Formation, ShapeFamily> = {
  "4-3-3": "frontThree",
  "3-4-3": "frontThree",
  "4-2-3-1": "midfield",
  "4-5-1": "midfield",
  "3-5-2": "midfield",
  "4-4-2": "compact",
  "5-3-2": "compact",
  "5-4-1": "compact",
}

const SHAPE_BEATS: Record<ShapeFamily, ShapeFamily> = {
  frontThree: "midfield",
  midfield: "compact",
  compact: "frontThree",
}

const STYLE_BEATS: Record<PlayStyle, PlayStyle> = {
  attacking: "balanced",
  balanced: "defensive",
  defensive: "attacking",
}

/** The power gap each circle opens between the two sides. */
export const MATCHUP_POWER = 2

/** 1 when it suits `mine`, -1 when it suits `theirs`, 0 when neither. */
export type MatchupVerdict = -1 | 0 | 1

export interface Matchup {
  shape: MatchupVerdict
  style: MatchupVerdict
}

function verdict<T>(mine: T, theirs: T, beats: (value: T) => T): MatchupVerdict {
  if (beats(mine) === theirs) return 1
  return beats(theirs) === mine ? -1 : 0
}

export function tacticalMatchup(mine: LiveTactics, theirs: LiveTactics): Matchup {
  return {
    shape: verdict(
      SHAPE_FAMILY[mine.formation],
      SHAPE_FAMILY[theirs.formation],
      (f) => SHAPE_BEATS[f]
    ),
    style: verdict(mine.style, theirs.style, (s) => STYLE_BEATS[s]),
  }
}

/** The matchup in power, for the side playing `mine`. */
export function matchupPower(mine: LiveTactics, theirs: LiveTactics): number {
  const { shape, style } = tacticalMatchup(mine, theirs)
  return (shape + style) * MATCHUP_POWER
}
