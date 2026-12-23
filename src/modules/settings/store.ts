import { defineStore } from "pinia"
import { ref, watch } from "vue"
import type { LegMode, MatchEventType, PlayoffSeedMode } from "@/modules/tournament/types"
import {
  DEFAULT_TIEBREAKER,
  normalizeTiebreaker,
  setSimConfig,
  setTableConfig,
  setPowerResolver,
  dynamicPower as withRating,
} from "@/engine"
import type { Tiebreaker } from "@/modules/tournament/types"
import { detectLocale, i18n, isRtl, loadLocale } from "@/i18n"
import type { Locale } from "@/i18n"
import { usePlayersStore } from "@/modules/players/store"
import { useRankingStore } from "@/modules/ranking/store"

export type Theme = "light" | "dark"
export type DrawType = "random" | "seeded" | "manual"
export type BracketStyle = "double-sided" | "classic" | "auto"
export type BracketQuality = "high" | "low"
export type TournamentListView = "list" | "grid"
export type TeamsSortKey = "default" | "name" | "power"
export type PlayersSortKey = "default" | "name" | "power"
export type TournamentsSortKey = "default" | "name" | "season"
export type HistorySortKey = "default" | "name" | "seasons"
/** Game minutes per real second is 2 at 1x, so a match runs about 45 seconds. */
export type LiveMatchSpeed = 1 | 2 | 4 | 10

const ALL_EVENT_TYPES: MatchEventType[] = ["goal", "penGoal", "ownGoal", "penMiss", "yellow", "red"]

export const useSettingsStore = defineStore("settings", () => {
  const theme = ref<Theme>("dark")
  // Phone language on first launch; a saved choice replaces it when settings hydrate.
  const locale = ref<Locale>(detectLocale())
  const primaryColor = ref<string | null>(null)
  const groupLegMode = ref<LegMode>("single")
  const knockoutLegMode = ref<LegMode>("single")
  const finalLegMode = ref<LegMode>("single")
  const surpriseFactor = ref(50)
  const showTeamAbbr = ref(false)
  const confettiOnWin = ref(true)
  const soundOnWin = ref(true)
  const drawCeremony = ref(true)
  /** Snowfall and the nav's snow cap, only in the winter season (useWinter). */
  const winterEffects = ref(true)
  /**
   * Whether the blueprint editor's walkthrough has been dismissed. The custom
   * format is the one screen in the app whose controls are not self-evident —
   * nothing else asks the user to drag a wire between two boxes — so it opens
   * with an explanation until they say they have read it.
   */
  const phasesGuideSeen = ref(false)
  /** First-launch walkthrough finished or skipped. Not part of resetAll: a reset must not replay it. */
  const onboardingSeen = ref(false)
  const newSeasonDrawType = ref<DrawType>("random")
  const newSeasonGroupDrawType = ref<DrawType>("random")
  const newSeasonPlayoffSeedMode = ref<PlayoffSeedMode>("cross")
  const tiebreaker = ref<Tiebreaker>([...DEFAULT_TIEBREAKER])
  const formFactorEnabled = ref(false)
  const homeAdvantage = ref(6)
  const redCardImpact = ref(true)
  const injuriesEnabled = ref(true)
  const fatigueFactorEnabled = ref(false)
  const moraleFactorEnabled = ref(false)
  const injuryFatigueImpact = ref(true)
  const usePlayerPower = ref(true)
  /** Simulations read each team's Elo rating on top of its static power (engine/season/elo.ts). */
  const dynamicPower = ref(false)
  const bracketStyle = ref<BracketStyle>("auto")
  const bracketQuality = ref<BracketQuality>("high")
  const bracketHighlightOnHover = ref(true)
  const bracketConnectorColors = ref(true)
  const winPoints = ref(3)
  const drawPoints = ref(1)
  const lossPoints = ref(0)
  const gradualReveal = ref(false)
  const autoAdvanceFixtureStage = ref(true)
  const liveMatchSpeed = ref<LiveMatchSpeed>(2)
  const tournamentListView = ref<TournamentListView>("list")
  const teamsListView = ref<TournamentListView>("list")
  const teamsSortKey = ref<TeamsSortKey>("default")
  const teamsSortAsc = ref(true)
  const playersListView = ref<TournamentListView>("list")
  const playersSortKey = ref<PlayersSortKey>("default")
  const playersSortAsc = ref(true)
  const tournamentsSortKey = ref<TournamentsSortKey>("default")
  const tournamentsSortAsc = ref(true)
  const historySortKey = ref<HistorySortKey>("default")
  const historySortAsc = ref(true)
  const liveEventFilter = ref<Record<MatchEventType, boolean>>({
    goal: true,
    penGoal: true,
    ownGoal: true,
    penMiss: true,
    yellow: true,
    red: true,
    sub: true,
  })

  watch(
    theme,
    (val) => {
      document.documentElement.setAttribute("data-theme", val)
    },
    { immediate: true }
  )

  watch(
    locale,
    async (val) => {
      await loadLocale(val)
      i18n.global.locale.value = val
      document.documentElement.setAttribute("lang", val)
      document.documentElement.setAttribute("dir", isRtl(val) ? "rtl" : "ltr")
    },
    { immediate: true }
  )

  watch(
    primaryColor,
    (val) => {
      const root = document.documentElement.style
      if (val) {
        root.setProperty("--accent", val)
        root.setProperty("--accent-hover", `color-mix(in srgb, ${val} 85%, black)`)
        root.setProperty("--accent-subtle", `color-mix(in srgb, ${val} 10%, transparent)`)
      } else {
        root.removeProperty("--accent")
        root.removeProperty("--accent-hover")
        root.removeProperty("--accent-subtle")
      }
    },
    { immediate: true }
  )

  watch(surpriseFactor, (val) => setSimConfig({ surpriseFactor: val }), { immediate: true })
  watch(
    tiebreaker,
    (val) => {
      // Builds before the ordered list saved one of two presets; hydrating one
      // rewrites it as the list it always meant.
      if (!Array.isArray(val)) {
        tiebreaker.value = normalizeTiebreaker(val)
        return
      }
      setTableConfig({ tiebreaker: val })
    },
    { immediate: true }
  )
  watch(formFactorEnabled, (val) => setSimConfig({ formFactor: val }), { immediate: true })
  watch(homeAdvantage, (val) => setSimConfig({ homeAdvantage: val }), { immediate: true })
  watch(redCardImpact, (val) => setSimConfig({ redCardImpact: val }), { immediate: true })
  watch(injuriesEnabled, (val) => setSimConfig({ injuriesEnabled: val }), { immediate: true })
  watch(fatigueFactorEnabled, (val) => setSimConfig({ fatigueFactor: val }), { immediate: true })
  watch(moraleFactorEnabled, (val) => setSimConfig({ moraleFactor: val }), { immediate: true })
  watch(injuryFatigueImpact, (val) => setSimConfig({ injuryFatigueImpact: val }), {
    immediate: true,
  })

  const playersStore = usePlayersStore()
  watch(
    [usePlayerPower, dynamicPower],
    ([players, dynamic]) => {
      if (!players && !dynamic) {
        setPowerResolver(null)
        return
      }
      // The rating moves the power the squad gives, not the bare static number,
      // so the two settings stack rather than one silently replacing the other.
      const ranking = dynamic ? useRankingStore() : null
      setPowerResolver((team) => {
        let power = team.power
        if (players) {
          const squad = playersStore.byTeam(team.id)
          if (squad.length) {
            const avgSquadPower = squad.reduce((sum, p) => sum + p.power, 0) / squad.length
            power = Math.round((team.power + avgSquadPower) / 2)
          }
        }
        return ranking ? withRating(power, ranking.rowOf(team.id)) : power
      })
    },
    { immediate: true }
  )

  function resetAll() {
    theme.value = "dark"
    locale.value = detectLocale()
    primaryColor.value = null
    groupLegMode.value = "single"
    knockoutLegMode.value = "single"
    finalLegMode.value = "single"
    surpriseFactor.value = 50
    showTeamAbbr.value = false
    confettiOnWin.value = true
    soundOnWin.value = true
    drawCeremony.value = true
    winterEffects.value = true
    phasesGuideSeen.value = false
    newSeasonDrawType.value = "random"
    newSeasonGroupDrawType.value = "random"
    newSeasonPlayoffSeedMode.value = "cross"
    tiebreaker.value = [...DEFAULT_TIEBREAKER]
    formFactorEnabled.value = false
    homeAdvantage.value = 6
    redCardImpact.value = true
    injuriesEnabled.value = true
    fatigueFactorEnabled.value = false
    moraleFactorEnabled.value = false
    injuryFatigueImpact.value = true
    usePlayerPower.value = true
    dynamicPower.value = false
    bracketStyle.value = "auto"
    bracketQuality.value = "high"
    bracketHighlightOnHover.value = true
    bracketConnectorColors.value = true
    winPoints.value = 3
    drawPoints.value = 1
    lossPoints.value = 0
    gradualReveal.value = false
    autoAdvanceFixtureStage.value = true
    liveMatchSpeed.value = 2
    tournamentListView.value = "list"
    teamsListView.value = "list"
    teamsSortKey.value = "default"
    teamsSortAsc.value = true
    playersListView.value = "list"
    playersSortKey.value = "default"
    playersSortAsc.value = true
    tournamentsSortKey.value = "default"
    tournamentsSortAsc.value = true
    historySortKey.value = "default"
    historySortAsc.value = true
    for (const type of ALL_EVENT_TYPES) liveEventFilter.value[type] = true
  }

  return {
    theme,
    locale,
    primaryColor,
    groupLegMode,
    knockoutLegMode,
    finalLegMode,
    surpriseFactor,
    showTeamAbbr,
    confettiOnWin,
    soundOnWin,
    drawCeremony,
    winterEffects,
    newSeasonDrawType,
    newSeasonGroupDrawType,
    newSeasonPlayoffSeedMode,
    tiebreaker,
    formFactorEnabled,
    homeAdvantage,
    redCardImpact,
    injuriesEnabled,
    fatigueFactorEnabled,
    moraleFactorEnabled,
    injuryFatigueImpact,
    usePlayerPower,
    dynamicPower,
    bracketStyle,
    bracketQuality,
    bracketHighlightOnHover,
    bracketConnectorColors,
    winPoints,
    drawPoints,
    lossPoints,
    gradualReveal,
    autoAdvanceFixtureStage,
    liveMatchSpeed,
    tournamentListView,
    teamsListView,
    teamsSortKey,
    teamsSortAsc,
    playersListView,
    playersSortKey,
    playersSortAsc,
    tournamentsSortKey,
    tournamentsSortAsc,
    historySortKey,
    historySortAsc,
    liveEventFilter,
    phasesGuideSeen,
    onboardingSeen,
    resetAll,
  }
})
