// The create form's fields and what each one starts as.
import { KNOCKOUT_STAGES, type DrawRules } from "@/domain"
import type {
  DrawType,
  KnockoutStage,
  LeaguePlayoffSeedMode,
  LegMode,
  PlayoffSeedMode,
  Tiebreaker,
  TournamentFormat,
} from "@/domain/types/tournament"
import type { Settings } from "@/data/settings/types"

export interface CreateValues {
  name: string
  /** Null until one is picked; the form then shows a starting colour. */
  pickedColor: string | null
  /** Ids of the teams picked so far. */
  selected: string[]
  format: TournamentFormat
  drawType: DrawType

  groupCount: number
  qualifiersPerGroup: number
  wildcardCount: number
  groupLegMode: LegMode

  hasThirdPlace: boolean
  doubleElim: boolean
  playoffSeedMode: PlayoffSeedMode
  roundLegModes: Record<KnockoutStage, LegMode>
  thirdPlaceLegMode: LegMode
  awayGoals: boolean
  redrawRounds: boolean
  finalLegMode: LegMode

  leagueLegMode: LegMode
  tierCount: number
  tierAssignments: Record<string, number>
  promotionCount: number
  promotionPlayoffSize: number
  playoffEnabled: boolean
  playoffQualifierCount: number
  leaguePlayoffSeedMode: LeaguePlayoffSeedMode

  swissOpponentCount: number
  swissPotCount: number
  swissLegMode: LegMode
  swissBalanceHomeAway: boolean
  swissDrawType: "random" | "seeded"

  tiebreaker: Tiebreaker
  winPoints: number
  drawPoints: number
  lossPoints: number

  /**
   * Picked when a Swiss ceremony opens so the animated reveal and the fixture
   * that gets committed on completion come from one seed; cleared after create.
   */
  pendingSwissSeed: number | null

  /**
   * Null follows the app-wide home advantage, which is what most tournaments
   * want; a number pins this one to its own.
   */
  homeAdvantage: number | null
  neutralFinal: boolean
  /** A transfer window before every new season; see domain/season/transfers.ts. */
  autoTransfers: boolean
  /** Category caps for the group draw and the first knockout round (domain/draw/drawRules.ts). */
  drawRules: DrawRules | null

  teamPointAdjustments: Record<string, number>
  teamPowerAdjustments: Record<string, number>
}

export function initialCreateValues(settings: Settings): CreateValues {
  return {
    name: "",
    pickedColor: null,
    selected: [],
    format: "bracket",
    drawType: settings.newSeasonDrawType,

    groupCount: 4,
    qualifiersPerGroup: 2,
    wildcardCount: 0,
    groupLegMode: settings.groupLegMode,

    hasThirdPlace: false,
    doubleElim: false,
    playoffSeedMode: settings.newSeasonPlayoffSeedMode,
    roundLegModes: Object.fromEntries(
      KNOCKOUT_STAGES.map((stage) => [stage, settings.knockoutLegMode])
    ) as Record<KnockoutStage, LegMode>,
    thirdPlaceLegMode: settings.knockoutLegMode,
    awayGoals: false,
    redrawRounds: false,
    finalLegMode: settings.finalLegMode,

    leagueLegMode: "single",
    tierCount: 1,
    tierAssignments: {},
    promotionCount: 1,
    promotionPlayoffSize: 0,
    playoffEnabled: false,
    playoffQualifierCount: 4,
    leaguePlayoffSeedMode: "seeded",

    // Swiss mirrors the Champions League league phase.
    swissOpponentCount: 8,
    swissPotCount: 4,
    swissLegMode: "single",
    swissBalanceHomeAway: true,
    swissDrawType: "seeded",

    tiebreaker: settings.tiebreaker,
    winPoints: settings.winPoints,
    drawPoints: settings.drawPoints,
    lossPoints: settings.lossPoints,

    pendingSwissSeed: null,

    homeAdvantage: null,
    neutralFinal: false,
    autoTransfers: false,
    drawRules: null,

    teamPointAdjustments: {},
    teamPowerAdjustments: {},
  }
}
