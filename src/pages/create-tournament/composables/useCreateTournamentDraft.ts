import { ref, computed, inject, provide, watch, type InjectionKey } from "vue"
import { useTeamsStore } from "@/data/teams/store"
import { useSettingsStore } from "@/data/settings/store"
import { useTournamentStore } from "@/data/tournament/store"
import {
  storedColor,
  TOURNAMENT_COLORS,
  tournamentColor,
} from "@/shared/constants/tournamentColors"
import { entryPhases, validatePhaseGraph, validateSwissConfig } from "@/domain"
import { refsOf } from "@/shared/composables/refsOf"
import { useVenueSummary } from "@/features/format/composables/useVenueSummary"
import { useDrawRulesSummary } from "@/features/format/composables/useDrawRulesSummary"
import type { PhaseGraphDraft } from "@/features/phases/composables/useCustomPhaseGraph"
import { initialCreateValues } from "../utils/createValues"
import { pickSwissDefaults } from "../utils/swissDefaults"
import { useCreateConfigHandlers } from "./useCreateConfigHandlers"
import { useCreateSummaries } from "./useCreateSummaries"

/**
 * Everything the create form holds before a tournament exists: the shape the
 * user is describing, the summaries shown on the config buttons, and the
 * rules that keep the shape buildable as the roster and the format change.
 *
 * It deliberately stops short of creating anything: the page owns the manual
 * draw and the ceremony, and `useCreateTournamentSubmit` owns the store call.
 * This stays a description of a tournament rather than a half-made one.
 *
 * Mirrors `useTournamentSettingsDraft`, which does the same job for a
 * tournament that already exists.
 */
export function useCreateTournamentDraft() {
  const teamsStore = useTeamsStore()
  const settingsStore = useSettingsStore()
  const tournamentStore = useTournamentStore()

  const fields = refsOf(initialCreateValues(settingsStore))
  const {
    name,
    pickedColor,
    selected,
    format,
    drawType,
    groupCount,
    qualifiersPerGroup,
    wildcardCount,
    playoffSeedMode,
    tierCount,
    tierAssignments,
    playoffEnabled,
    playoffQualifierCount,
    swissOpponentCount,
    swissPotCount,
    swissDrawType,
    homeAdvantage,
    neutralFinal,
    drawRules,
  } = fields

  const startColor = storedColor(
    TOURNAMENT_COLORS[Math.floor(Math.random() * TOURNAMENT_COLORS.length)]
  )
  /** A name already in use starts that competition's next season, so its colour stays. */
  const color = computed({
    get: () => {
      if (pickedColor.value) return pickedColor.value
      const series = tournamentStore.tournaments.find((t) => t.name === name.value.trim())
      return series ? storedColor(tournamentColor(series)) : startColor
    },
    set: (value) => (pickedColor.value = value),
  })

  const allTeams = computed(() => teamsStore.teams)
  const selectedTeams = computed(() => {
    const ids = new Set(selected.value)
    return allTeams.value.filter((t) => ids.has(t.id))
  })

  // Swiss is the one format whose settings can describe an impossible fixture,
  // so creation stays blocked until the shape validates.
  const swissErrors = computed(() =>
    format.value === "swiss"
      ? validateSwissConfig(
          selectedTeams.value.length,
          swissOpponentCount.value,
          swissDrawType.value === "seeded" ? swissPotCount.value : 1
        )
      : []
  )
  // Custom format: the phase graph the user drew in the Phases modal. Held here
  // rather than inside that modal so it survives closing and reopening it, and
  // so the Create button can be blocked on the same validation the modal shows.
  const phaseGraph = ref<PhaseGraphDraft>({ phases: [], phaseEdges: [] })

  /** The phase graph holds the user's own edits, which loading a template would throw away. */
  const graphEdited = ref(false)
  /** The field size the loaded template was made for, while the graph is still that template. */
  const templateTeams = ref<number | null>(null)

  const phaseGraphErrors = computed(() =>
    format.value === "custom"
      ? validatePhaseGraph(
          phaseGraph.value.phases,
          phaseGraph.value.phaseEdges,
          selectedTeams.value.length
        )
      : []
  )

  /** The phase the whole field enters — the only one with a draw at creation. */
  const entryPhase = computed(
    () => entryPhases(phaseGraph.value.phases, phaseGraph.value.phaseEdges)[0]
  )

  const canCreate = computed(
    () =>
      !!name.value.trim() &&
      selected.value.length >= 2 &&
      swissErrors.value.length === 0 &&
      phaseGraphErrors.value.length === 0
  )

  // Estimated size of the knockout bracket, used only to decide which round
  // rows (r64…semifinal) the knockout config modal shows.
  const bracketTeamCount = computed(() => {
    if (format.value === "group+bracket") {
      return groupCount.value * qualifiersPerGroup.value + wildcardCount.value
    }
    if (format.value === "league" || format.value === "swiss") return playoffQualifierCount.value
    return selectedTeams.value.length
  })

  const tierNames = computed(() => {
    const names: string[] = []
    for (let i = 0; i < tierCount.value; i++) {
      names.push(i === 0 ? "Division 1" : `Division ${i + 1}`)
    }
    return names
  })

  const teamsPerTier = computed(() => {
    const buckets: string[][] = Array.from({ length: tierCount.value }, () => [])
    for (const team of selectedTeams.value) {
      const tier = tierAssignments.value[team.id] ?? 0
      buckets[Math.min(tier, tierCount.value - 1)].push(team.id)
    }
    return buckets
  })

  /**
   * A final to move to neutral ground: any bracket, or a league whose playoff
   * is on (Swiss always has one). A custom graph sets it per knockout phase.
   */
  const hasFinal = computed(() => {
    if (format.value === "custom") return false
    if (format.value === "league") return playoffEnabled.value
    return true
  })

  const venueConfigSummary = useVenueSummary(homeAdvantage, neutralFinal, hasFinal)

  /** Formats with a draw the rules can shape: groups, or a bracket drawn from the field. */
  const hasDrawRules = computed(() => ["bracket", "group+bracket", "custom"].includes(format.value))
  const drawRulesGroups = computed(
    () =>
      format.value === "group+bracket" ||
      (format.value === "custom" && phaseGraph.value.phases.some((p) => p.kind === "group"))
  )
  /** The group count the draw rules are checked against: the group stage, or the entry group phase. */
  const drawRulesGroupCount = computed(() => {
    if (!drawRulesGroups.value) return undefined
    if (format.value === "group+bracket") return groupCount.value
    const cfg = entryPhase.value?.config
    return cfg?.kind === "group" ? cfg.group.groupCount : undefined
  })
  const drawRulesSummary = useDrawRulesSummary(drawRules, drawRulesGroups)

  // ── Keeping the shape buildable ────────────────────────────────────────

  function applySwissDefaults() {
    const shape = pickSwissDefaults(selectedTeams.value.length)
    if (!shape) return
    swissOpponentCount.value = shape.opponents
    swissPotCount.value = shape.pots
  }

  watch(format, (f) => {
    if (f === "swiss") {
      drawType.value = swissDrawType.value
      applySwissDefaults()
      playoffQualifierCount.value = Math.max(
        2,
        Math.min(playoffQualifierCount.value, selectedTeams.value.length)
      )
      return
    }
    if (f === "league") return
    drawType.value =
      f === "group+bracket" ? settingsStore.newSeasonGroupDrawType : settingsStore.newSeasonDrawType
    if (f === "group+bracket") {
      playoffSeedMode.value = settingsStore.newSeasonPlayoffSeedMode
    }
  })

  // Changing the roster changes what shapes are possible, so re-pick rather
  // than leaving a now-invalid config behind.
  watch(
    () => selected.value.length,
    (count) => {
      if (format.value !== "swiss") return
      if (swissErrors.value.length) applySwissDefaults()
      playoffQualifierCount.value = Math.max(2, Math.min(playoffQualifierCount.value, count))
    }
  )

  return {
    ...fields,
    ...useCreateSummaries(fields, phaseGraph),
    ...useCreateConfigHandlers(fields),
    color,
    phaseGraph,
    phaseGraphErrors,
    graphEdited,
    templateTeams,
    entryPhase,
    hasFinal,
    venueConfigSummary,
    hasDrawRules,
    drawRulesGroupCount,
    drawRulesSummary,
    allTeams,
    selectedTeams,
    swissErrors,
    canCreate,
    bracketTeamCount,
    tierNames,
    teamsPerTier,
  }
}

export type CreateTournamentDraft = ReturnType<typeof useCreateTournamentDraft>

const DRAFT_KEY: InjectionKey<CreateTournamentDraft> = Symbol("createTournamentDraft")

/** Shares the page's draft with the parts of the form that edit most of it. */
export function provideCreateDraft(draft: CreateTournamentDraft) {
  provide(DRAFT_KEY, draft)
}

export function useCreateDraft(): CreateTournamentDraft {
  const draft = inject(DRAFT_KEY)
  if (!draft) throw new Error("useCreateDraft() needs provideCreateDraft() above it")
  return draft
}
