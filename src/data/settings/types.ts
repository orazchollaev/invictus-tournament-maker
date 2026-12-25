// data/settings/types.ts
import type { Locale } from "@/shared/i18n"
import type {
  DrawType,
  LegMode,
  MatchEventType,
  PlayoffSeedMode,
  Tiebreaker,
} from "@/domain/types/tournament"

export type Theme = "light" | "dark"
export type BracketStyle = "double-sided" | "classic" | "auto"
export type BracketQuality = "high" | "low"
export type TournamentListView = "list" | "grid"
export type TeamsSortKey = "default" | "name" | "power"
export type PlayersSortKey = "default" | "name" | "power"
export type TournamentsSortKey = "default" | "name" | "season"
export type HistorySortKey = "default" | "name" | "seasons"
/** Game minutes per real second is 2 at 1x, so a match runs about 45 seconds. */
export type LiveMatchSpeed = 1 | 2 | 4 | 10

export interface Settings {
  // ── Look ──
  theme: Theme
  locale: Locale
  /** Null follows the theme's own accent. */
  primaryColor: string | null

  // ── New tournaments ──
  groupLegMode: LegMode
  knockoutLegMode: LegMode
  finalLegMode: LegMode

  /** How often a weaker side wins, 0 to 100. */
  surpriseFactor: number
  showTeamAbbr: boolean
  confettiOnWin: boolean
  soundOnWin: boolean
  drawCeremony: boolean
  /** Snowfall and the nav's snow cap, only in the winter season (useWinter). */
  winterEffects: boolean

  newSeasonDrawType: DrawType
  newSeasonGroupDrawType: DrawType
  newSeasonPlayoffSeedMode: PlayoffSeedMode
  tiebreaker: Tiebreaker

  // ── Simulation ──
  formFactorEnabled: boolean
  homeAdvantage: number
  redCardImpact: boolean
  injuriesEnabled: boolean
  fatigueFactorEnabled: boolean
  moraleFactorEnabled: boolean
  injuryFatigueImpact: boolean
  usePlayerPower: boolean
  /** Simulations read each team's Elo rating on top of its static power (domain/season/elo.ts). */
  dynamicPower: boolean

  // ── Bracket ──
  bracketStyle: BracketStyle
  bracketQuality: BracketQuality
  bracketHighlightOnHover: boolean
  bracketConnectorColors: boolean

  // ── Points ──
  winPoints: number
  drawPoints: number
  lossPoints: number

  // ── Playing ──
  gradualReveal: boolean
  autoAdvanceFixtureStage: boolean
  liveMatchSpeed: LiveMatchSpeed

  // ── Lists ──
  tournamentListView: TournamentListView
  teamsListView: TournamentListView
  teamsSortKey: TeamsSortKey
  teamsSortAsc: boolean
  playersListView: TournamentListView
  playersSortKey: PlayersSortKey
  playersSortAsc: boolean
  tournamentsSortKey: TournamentsSortKey
  tournamentsSortAsc: boolean
  historySortKey: HistorySortKey
  historySortAsc: boolean
  /** Which events a match's timeline shows. */
  liveEventFilter: Record<MatchEventType, boolean>

  // ── Shown once ──
  /**
   * Whether the blueprint editor's walkthrough has been dismissed. The custom
   * format is the one screen in the app whose controls are not self-evident —
   * nothing else asks the user to drag a wire between two boxes — so it opens
   * with an explanation until they say they have read it.
   */
  phasesGuideSeen: boolean
  /** First-launch walkthrough finished or skipped. A reset leaves it alone: it must not replay. */
  onboardingSeen: boolean
}
