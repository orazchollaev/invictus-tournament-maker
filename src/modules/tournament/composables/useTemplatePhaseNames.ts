import { computed } from "vue"
import { useI18n } from "vue-i18n"
import type { TemplatePhaseNames } from "@/engine"

/** Phase labels for a template, in the user's language: a phase keeps the name it is built with. */
export function useTemplatePhaseNames() {
  const { t } = useI18n()
  return computed<TemplatePhaseNames>(() => ({
    groups: t("tournament.tabs.groups"),
    league: t("tournament.tabs.swissPhase"),
    playoff: t("tournament.tabs.playoff"),
    knockout: t("tournament.tabs.bracket"),
  }))
}
