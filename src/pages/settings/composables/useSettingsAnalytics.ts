import { onMounted, onUnmounted } from "vue"
import { useSettingsStore } from "@/data/settings/store"
import { logEvent } from "@/shared/composables/useAnalytics"

/* The language gets its own from/to event where it is changed: a snapshot diff
   can only say "something changed", not what to. This covers the rest, where an
   event per control would be a lot of near-identical wiring for little gain. */
const TRACKED_SETTINGS_KEYS = [
  "theme",
  "primaryColor",
  "groupLegMode",
  "knockoutLegMode",
  "finalLegMode",
  "surpriseFactor",
  "showTeamAbbr",
  "confettiOnWin",
  "soundOnWin",
  "drawCeremony",
  "newSeasonDrawType",
  "newSeasonGroupDrawType",
  "newSeasonPlayoffSeedMode",
  "tiebreaker",
  "formFactorEnabled",
  "homeAdvantage",
  "redCardImpact",
  "injuriesEnabled",
  "fatigueFactorEnabled",
  "moraleFactorEnabled",
  "injuryFatigueImpact",
  "usePlayerPower",
  "dynamicPower",
  "bracketStyle",
  "bracketQuality",
  "bracketHighlightOnHover",
  "bracketConnectorColors",
  "winPoints",
  "drawPoints",
  "lossPoints",
  "gradualReveal",
  "autoAdvanceFixtureStage",
  "liveMatchSpeed",
] as const

/**
 * Reports the settings that changed while the page was open. Diffed on unmount
 * rather than watched, so hydrating the persisted values on app launch never
 * counts as the user changing anything.
 */
export function useSettingsAnalytics() {
  const settings = useSettingsStore()
  let before: Partial<Record<(typeof TRACKED_SETTINGS_KEYS)[number], unknown>> = {}

  onMounted(() => {
    before = Object.fromEntries(TRACKED_SETTINGS_KEYS.map((key) => [key, settings[key]]))
  })
  onUnmounted(() => {
    for (const key of TRACKED_SETTINGS_KEYS) {
      const value = settings[key]
      if (before[key] !== value) void logEvent("setting_changed", { key, value: String(value) })
    }
  })
}
