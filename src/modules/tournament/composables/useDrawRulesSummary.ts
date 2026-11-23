import { computed, type Ref } from "vue"
import { useI18n } from "vue-i18n"
import type { DrawRules } from "@/engine"

/** The draw-rules config button's one-line summary, shared by the create and settings pages. */
export function useDrawRulesSummary(rules: Ref<DrawRules | null>, hasGroups: Ref<boolean>) {
  const { t } = useI18n()
  return computed(() => {
    const r = rules.value
    if (!r) return t("drawRules.off")
    const parts = [r.categoryKey]
    if (hasGroups.value) parts.push(t("drawRules.maxShort", { n: r.maxPerGroup }))
    if (r.separateFirstRound) parts.push(t("drawRules.separateShort"))
    return parts.join(" · ")
  })
}
