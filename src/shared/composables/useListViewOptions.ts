import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { Grid3x3, List } from "@lucide/vue"

/** The list/grid choice the list pages offer in their filter menu. */
export function useListViewOptions() {
  const { t } = useI18n()
  return computed(() => [
    { value: "list", label: t("tournaments.viewList"), icon: List },
    { value: "grid", label: t("tournaments.viewGrid"), icon: Grid3x3 },
  ])
}
