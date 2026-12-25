import { ref, computed, inject, provide, watch, type InjectionKey } from "vue"
import { useI18n } from "vue-i18n"
import { useTeamsStore } from "@/data/teams/store"
import { useSettingsStore } from "@/data/settings/store"
import {
  entryPhases,
  topoOrder,
  validatePhaseGraph,
  validateSwissConfig,
  type DrawRules,
} from "@/domain"
import type {
  KnockoutStage,
  LegMode,
  PlayoffSeedMode,
  Tiebreaker,
  LeaguePlayoffSeedMode,
  TournamentFormat,
} from "@/domain/types/tournament"
import type {
  GroupConfigPayload,
  KnockoutConfigPayload,
  LeagueConfigPayload,
  SwissConfigPayload,
  VenueConfigPayload,
} from "@/features/format/utils/types"
import { useVenueSummary } from "@/features/format/composables/useVenueSummary"
import { useDrawRulesSummary } from "@/features/format/composables/useDrawRulesSummary"
import type { PhaseGraphDraft } from "@/features/phases/composables/useCustomPhaseGraph"

export type CreateDrawType = "random" | "seeded" | "manual"

const KNOCKOUT_STAGES: KnockoutStage[] = ["r64", "r32", "r16", "quarterfinal", "semifinal"]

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
  const { t } = useI18n()
  const teamsStore = useTeamsStore()
  const settingsStore = useSettingsStore()

  const name = ref("")
  const selected = ref<string[]>([])
  const format = ref<TournamentFormat>("bracket")
  const drawType = ref<CreateDrawType>(settingsStore.newSeasonDrawType)

  const groupCount = ref(4)
  const qualifiersPerGroup = ref(2)
  const wildcardCount = ref(0)
  const groupLegMode = ref<LegMode>(settingsStore.groupLegMode)

  const hasThirdPlace = ref(false)
  const doubleElim = ref(false)
  const playoffSeedMode = ref<PlayoffSeedMode>(settingsStore.newSeasonPlayoffSeedMode)
  const roundLegModes = ref<Record<KnockoutStage, LegMode>>(
    Object.fromEntries(KNOCKOUT_STAGES.map((s) => [s, settingsStore.knockoutLegMode])) as Record<
      KnockoutStage,
      LegMode
    >
  )
  const thirdPlaceLegMode = ref<LegMode>(settingsStore.knockoutLegMode)
  const awayGoals = ref(false)
  const redrawRounds = ref(false)
  const finalLegMode = ref<LegMode>(settingsStore.finalLegMode)

  const leagueLegMode = ref<LegMode>("single")
  const tierCount = ref(1)
  const tierAssignments = ref<Record<string, number>>({})
  const promotionCount = ref(1)
  const promotionPlayoffSize = ref(0)
  const playoffEnabled = ref(false)
  const playoffQualifierCount = ref(4)
  const leaguePlayoffSeedMode = ref<LeaguePlayoffSeedMode>("seeded")

  // Swiss defaults mirror the Champions League league phase.
  const swissOpponentCount = ref(8)
  const swissPotCount = ref(4)
  const swissLegMode = ref<LegMode>("single")
  const swissBalanceHomeAway = ref(true)
  const swissDrawType = ref<"random" | "seeded">("seeded")

  const tiebreaker = ref<Tiebreaker>(settingsStore.tiebreaker)
  const winPoints = ref(settingsStore.winPoints)
  const drawPoints = ref(settingsStore.drawPoints)
  const lossPoints = ref(settingsStore.lossPoints)

  // Picked when a Swiss ceremony opens so the animated reveal and the fixture
  // that gets committed on completion come from one seed; cleared after create.
  const pendingSwissSeed = ref<number | null>(null)

  // null = follow the app-wide home advantage, which is what most
  // tournaments want; a number pins this one to its own.
  const homeAdvantage = ref<number | null>(null)
  const neutralFinal = ref(false)
  /** A transfer window before every new season; see domain/season/transfers.ts. */
  const autoTransfers = ref(false)
  /** Category caps for the group draw and the first knockout round (domain/draw/drawRules.ts). */
  const drawRules = ref<DrawRules | null>(null)

  const teamPointAdjustments = ref<Record<string, number>>({})
  const teamPowerAdjustments = ref<Record<string, number>>({})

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

  const phasesSummary = computed(() => {
    const phases = phaseGraph.value.phases
    if (!phases.length) return t("tournament.phases.summaryEmpty")
    // "3 phases · Groups -> League -> Cup", in the order the graph runs.
    const ordered = topoOrder(phases, phaseGraph.value.phaseEdges) ?? phases
    return `${t("tournament.phases.summary", { count: phases.length })} · ${ordered
      .map((p) => p.name)
      .join(" → ")}`
  })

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

  // ── Config-button summaries ────────────────────────────────────────────

  const groupConfigSummary = computed(() => {
    const base = t("tournament.create.config.groupsAndAdvance", {
      groups: groupCount.value,
      advance: qualifiersPerGroup.value * groupCount.value,
    })
    if (wildcardCount.value <= 0) return base
    return `${base} · ${t("tournament.create.config.wildcardsShort", { n: wildcardCount.value })}`
  })

  const knockoutConfigSummary = computed(() => {
    if (format.value === "league" || format.value === "swiss") {
      return t("tournament.create.config.playoffShort", { n: playoffQualifierCount.value })
    }
    const seedLabels: Record<string, string> = {
      cross: t("tournament.create.cross"),
      "no-same-group": t("tournament.create.noRematch"),
      random: t("common.random"),
      manual: t("common.manual"),
    }
    const drawLabel =
      format.value === "group+bracket"
        ? seedLabels[playoffSeedMode.value]
        : t(`common.${drawType.value}`)
    const thirdPlace = doubleElim.value
      ? t("tournament.create.doubleElim")
      : hasThirdPlace.value
        ? t("tournament.create.config.thirdPlaceOn")
        : t("tournament.create.config.noThirdPlace")
    return `${drawLabel} · ${thirdPlace}`
  })

  const swissConfigSummary = computed(() => {
    const opponents = t("tournament.create.config.swissOpponentsShort", {
      n: swissOpponentCount.value,
    })
    const draw =
      swissDrawType.value === "seeded" && swissPotCount.value > 1
        ? t("tournament.create.config.swissPotsShort", { n: swissPotCount.value })
        : t("common.random")
    return opponents + " · " + draw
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

  const leagueConfigSummary = computed(() =>
    tierCount.value > 1
      ? t("tournament.create.config.divisionsShort", { n: tierCount.value })
      : t("tournament.create.config.singleDivisionShort")
  )

  // ── Modal results ──────────────────────────────────────────────────────
  // Each config modal edits its own draft and only reaches these on Save.

  function applyGroupConfig(payload: GroupConfigPayload) {
    drawType.value = payload.drawType
    groupCount.value = payload.groupCount
    qualifiersPerGroup.value = payload.qualifiersPerGroup
    wildcardCount.value = payload.wildcardCount
    groupLegMode.value = payload.groupLegMode
    tiebreaker.value = payload.tiebreaker
    winPoints.value = payload.winPoints
    drawPoints.value = payload.drawPoints
    lossPoints.value = payload.lossPoints
  }

  function applyKnockoutConfig(payload: KnockoutConfigPayload) {
    if (format.value !== "group+bracket") drawType.value = payload.drawType
    doubleElim.value = payload.doubleElim
    hasThirdPlace.value = payload.hasThirdPlace && !payload.doubleElim
    roundLegModes.value = payload.roundLegModes
    thirdPlaceLegMode.value = payload.thirdPlaceLegMode
    awayGoals.value = payload.awayGoals
    redrawRounds.value = payload.redrawRounds
    finalLegMode.value = payload.finalLegMode
    playoffQualifierCount.value = payload.playoffQualifierCount
    leaguePlayoffSeedMode.value = payload.leaguePlayoffSeedMode
    playoffSeedMode.value = payload.groupPlayoffSeedMode
  }

  function applySwissConfig(payload: SwissConfigPayload) {
    swissOpponentCount.value = payload.opponentCount
    swissPotCount.value = payload.potCount
    swissLegMode.value = payload.legMode
    swissBalanceHomeAway.value = payload.balanceHomeAway
    swissDrawType.value = payload.drawType === "random" ? "random" : "seeded"
    drawType.value = swissDrawType.value
    tiebreaker.value = payload.tiebreaker
    winPoints.value = payload.winPoints
    drawPoints.value = payload.drawPoints
    lossPoints.value = payload.lossPoints
  }

  function applyVenueConfig(payload: VenueConfigPayload) {
    homeAdvantage.value = payload.homeAdvantage
    neutralFinal.value = payload.neutralFinal
  }

  function applyLeagueConfig(payload: LeagueConfigPayload) {
    leagueLegMode.value = payload.leagueLegMode
    tierCount.value = payload.tierCount
    tierAssignments.value = payload.tierAssignments
    promotionCount.value = payload.promotionCount
    promotionPlayoffSize.value = payload.promotionPlayoffSize
    tiebreaker.value = payload.tiebreaker
    winPoints.value = payload.winPoints
    drawPoints.value = payload.drawPoints
    lossPoints.value = payload.lossPoints
  }

  // ── Keeping the shape buildable ────────────────────────────────────────

  /**
   * Picks a Swiss shape that is actually buildable for this many teams,
   * preferring the Champions League defaults (8 opponents, 4 pots) and stepping
   * down from there. Without this, selecting Swiss with, say, 10 teams would
   * leave the form in an invalid state the user has to go and fix by hand.
   */
  function pickSwissDefaults(teamCount: number) {
    for (let opp = Math.min(8, teamCount - 1); opp >= 2; opp--) {
      for (const pots of [4, 3, 2, 1]) {
        if (!validateSwissConfig(teamCount, opp, pots).length) return { opp, pots }
      }
    }
    return { opp: 0, pots: 1 }
  }

  function applySwissDefaults() {
    const { opp, pots } = pickSwissDefaults(selectedTeams.value.length)
    if (!opp) return
    swissOpponentCount.value = opp
    swissPotCount.value = pots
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
    name,
    selected,
    format,
    phaseGraph,
    phaseGraphErrors,
    graphEdited,
    templateTeams,
    entryPhase,
    phasesSummary,
    drawType,
    groupCount,
    qualifiersPerGroup,
    wildcardCount,
    groupLegMode,
    hasThirdPlace,
    doubleElim,
    playoffSeedMode,
    roundLegModes,
    thirdPlaceLegMode,
    awayGoals,
    redrawRounds,
    finalLegMode,
    leagueLegMode,
    tierCount,
    tierAssignments,
    promotionCount,
    promotionPlayoffSize,
    playoffEnabled,
    playoffQualifierCount,
    leaguePlayoffSeedMode,
    swissOpponentCount,
    swissPotCount,
    swissLegMode,
    swissBalanceHomeAway,
    swissDrawType,
    tiebreaker,
    winPoints,
    drawPoints,
    lossPoints,
    pendingSwissSeed,
    homeAdvantage,
    neutralFinal,
    autoTransfers,
    hasFinal,
    venueConfigSummary,
    drawRules,
    hasDrawRules,
    drawRulesGroupCount,
    drawRulesSummary,
    teamPointAdjustments,
    teamPowerAdjustments,
    allTeams,
    selectedTeams,
    swissErrors,
    canCreate,
    bracketTeamCount,
    tierNames,
    teamsPerTier,
    groupConfigSummary,
    knockoutConfigSummary,
    swissConfigSummary,
    leagueConfigSummary,
    applyGroupConfig,
    applyKnockoutConfig,
    applySwissConfig,
    applyLeagueConfig,
    applyVenueConfig,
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
