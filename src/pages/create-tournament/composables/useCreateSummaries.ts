import { computed, type Ref } from "vue"
import { useI18n } from "vue-i18n"
import { topoOrder } from "@/domain"
import type { RefsOf } from "@/shared/composables/refsOf"
import type { PhaseGraphDraft } from "@/features/phases/composables/useCustomPhaseGraph"
import type { CreateValues } from "../utils/createValues"

/** The line under each config button: what is set, without opening its modal. */
export function useCreateSummaries(fields: RefsOf<CreateValues>, phaseGraph: Ref<PhaseGraphDraft>) {
  const { t } = useI18n()
  const {
    format,
    drawType,
    groupCount,
    qualifiersPerGroup,
    wildcardCount,
    hasThirdPlace,
    doubleElim,
    playoffSeedMode,
    playoffQualifierCount,
    tierCount,
    swissOpponentCount,
    swissPotCount,
    swissDrawType,
  } = fields

  const phasesSummary = computed(() => {
    const phases = phaseGraph.value.phases
    if (!phases.length) return t("tournament.phases.summaryEmpty")
    // "3 phases · Groups -> League -> Cup", in the order the graph runs.
    const ordered = topoOrder(phases, phaseGraph.value.phaseEdges) ?? phases
    return `${t("tournament.phases.summary", { count: phases.length })} · ${ordered
      .map((p) => p.name)
      .join(" → ")}`
  })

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

  const leagueConfigSummary = computed(() =>
    tierCount.value > 1
      ? t("tournament.create.config.divisionsShort", { n: tierCount.value })
      : t("tournament.create.config.singleDivisionShort")
  )

  return {
    phasesSummary,
    groupConfigSummary,
    knockoutConfigSummary,
    swissConfigSummary,
    leagueConfigSummary,
  }
}
