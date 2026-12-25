// data/settings/defaults.ts
import { DEFAULT_TIEBREAKER } from "@/domain"
import { detectLocale } from "@/shared/i18n"
import type { Settings } from "./types"

/**
 * Every setting as it is before the user touches it, and after a reset. A new
 * setting is added here and to its type; the store takes it from there.
 */
export function defaultSettings(): Settings {
  return {
    theme: "dark",
    // The phone's language on first launch; a saved choice replaces it on load.
    locale: detectLocale(),
    primaryColor: null,
    groupLegMode: "single",
    knockoutLegMode: "single",
    finalLegMode: "single",
    surpriseFactor: 50,
    showTeamAbbr: false,
    confettiOnWin: true,
    soundOnWin: true,
    drawCeremony: true,
    winterEffects: true,
    newSeasonDrawType: "random",
    newSeasonGroupDrawType: "random",
    newSeasonPlayoffSeedMode: "cross",
    tiebreaker: [...DEFAULT_TIEBREAKER],
    formFactorEnabled: false,
    homeAdvantage: 6,
    redCardImpact: true,
    injuriesEnabled: true,
    fatigueFactorEnabled: false,
    moraleFactorEnabled: false,
    injuryFatigueImpact: true,
    usePlayerPower: true,
    dynamicPower: false,
    bracketStyle: "auto",
    bracketQuality: "high",
    bracketHighlightOnHover: true,
    bracketConnectorColors: true,
    winPoints: 3,
    drawPoints: 1,
    lossPoints: 0,
    gradualReveal: false,
    autoAdvanceFixtureStage: true,
    liveMatchSpeed: 2,
    tournamentListView: "list",
    teamsListView: "list",
    teamsSortKey: "default",
    teamsSortAsc: true,
    playersListView: "list",
    playersSortKey: "default",
    playersSortAsc: true,
    tournamentsSortKey: "default",
    tournamentsSortAsc: true,
    historySortKey: "default",
    historySortAsc: true,
    liveEventFilter: {
      goal: true,
      penGoal: true,
      ownGoal: true,
      penMiss: true,
      yellow: true,
      red: true,
      sub: true,
    },
    phasesGuideSeen: false,
    onboardingSeen: false,
  }
}
