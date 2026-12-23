// Payloads the format-config modals hand back. They live here rather than on a
// modal so the create page and the settings page depend on the same shape --
// the two used to declare an interface each, and the copies drifted.
import type {
  DrawType,
  KnockoutStage,
  LeaguePlayoffSeedMode,
  LegMode,
  PlayoffSeedMode,
  Tiebreaker,
} from "@/modules/tournament/types"

export interface KnockoutConfigPayload {
  drawType: DrawType
  doubleElim: boolean
  hasThirdPlace: boolean
  roundLegModes: Record<KnockoutStage, LegMode>
  finalLegMode: LegMode
  thirdPlaceLegMode: LegMode
  awayGoals: boolean
  redrawRounds: boolean
  /** How many of a league's places reach its play-off. */
  playoffQualifierCount: number
  leaguePlayoffSeedMode: LeaguePlayoffSeedMode
  /** How a group stage's qualifiers are paired in the bracket. */
  groupPlayoffSeedMode: PlayoffSeedMode
}

export interface LeagueConfigPayload {
  leagueLegMode: LegMode
  tierCount: number
  /** Team id → division, set by hand while the tournament is being made. */
  tierAssignments: Record<string, number>
  promotionCount: number
  promotionPlayoffSize: number
  tiebreaker: Tiebreaker
  winPoints: number
  drawPoints: number
  lossPoints: number
}

export interface SwissConfigPayload {
  opponentCount: number
  potCount: number
  legMode: LegMode
  balanceHomeAway: boolean
  drawType: DrawType
  tiebreaker: Tiebreaker
  winPoints: number
  drawPoints: number
  lossPoints: number
}

export interface VenueConfigPayload {
  /** The tournament's own home edge; null follows the app-wide setting. */
  homeAdvantage: number | null
  neutralFinal: boolean
}

export interface GroupConfigPayload {
  drawType: DrawType
  groupCount: number
  qualifiersPerGroup: number
  wildcardCount: number
  groupLegMode: LegMode
  tiebreaker: Tiebreaker
  winPoints: number
  drawPoints: number
  lossPoints: number
}
