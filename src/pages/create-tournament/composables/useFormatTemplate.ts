import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { showConfirm } from "@/shared/composables/useDialog"
import type { PortableFormat } from "@/domain"
import type { CreateTournamentDraft } from "./useCreateTournamentDraft"
import type { PhaseGraphDraft } from "@/features/phases/composables/useCustomPhaseGraph"

/**
 * Format templates on the create page: a famous competition shape or one of
 * the user's own, loaded as a custom format, and the current graph offered
 * back for saving.
 */
export function useFormatTemplate({
  format,
  phaseGraph,
  phaseGraphErrors,
  graphEdited,
  templateTeams,
  selected,
}: CreateTournamentDraft) {
  const { t } = useI18n()

  async function applyTemplate(f: PortableFormat) {
    if (graphEdited.value && phaseGraph.value.phases.length) {
      const replace = await showConfirm(t("templates.replaceConfirm"), {
        confirmLabel: t("templates.replace"),
        dangerous: true,
      })
      if (!replace) return
    }
    format.value = "custom"
    phaseGraph.value = { phases: f.phases, phaseEdges: f.phaseEdges }
    templateTeams.value = f.teamCount
    graphEdited.value = false
  }

  /** A graph saved from the editor is the user's own: the template it came from no longer describes it. */
  function savePhaseGraph(graph: PhaseGraphDraft) {
    phaseGraph.value = graph
    graphEdited.value = true
    templateTeams.value = null
  }

  /** What the template sheet offers to save: the custom format, once it is valid. */
  const currentFormat = computed<PortableFormat | undefined>(() =>
    format.value === "custom" &&
    phaseGraph.value.phases.length &&
    !phaseGraphErrors.value.length &&
    selected.value.length >= 2
      ? { teamCount: selected.value.length, ...phaseGraph.value }
      : undefined
  )

  const templateSummary = computed(() =>
    templateTeams.value && format.value === "custom"
      ? t("templates.loaded", { n: templateTeams.value })
      : t("templates.summary")
  )

  return { applyTemplate, savePhaseGraph, currentFormat, templateSummary }
}
