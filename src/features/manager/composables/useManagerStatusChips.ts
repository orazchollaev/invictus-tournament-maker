// The managed side's standing as chips: the stage first, then how it is doing
// there. The panel shows both; a past season in the career list only the last.
import { useI18n } from "vue-i18n"
import { useEngineLabels } from "@/shared/composables/useEngineLabels"
import type { ManagerStatus } from "@/domain/manager/managerStatus"

export interface StatusChip {
  label: string
  variant: "neutral" | "accent" | "success" | "danger" | "gold"
}

export function useManagerStatusChips() {
  const { t } = useI18n()
  const { engineLabel } = useEngineLabels()

  return function statusChips(s: ManagerStatus | null): StatusChip[] {
    if (!s) return []
    if (s.kind === "champion")
      return [{ label: `🏆 ${t("manager.status.champion")}`, variant: "gold" }]

    if (s.kind === "table") {
      const chips: StatusChip[] = []
      if (s.stage) chips.push({ label: engineLabel(s.stage), variant: "neutral" })
      chips.push({
        label: t("manager.status.position", { n: s.position, total: s.total }),
        variant: "accent",
      })
      if (s.state === "qualified")
        chips.push({ label: t("manager.status.qualified"), variant: "success" })
      if (s.state === "out")
        chips.push({ label: t("manager.status.eliminated"), variant: "danger" })
      return chips
    }

    return [
      {
        label: s.stage ? engineLabel(s.stage) : t("manager.status.thirdPlace"),
        variant: "neutral",
      },
      s.state === "out"
        ? { label: t("manager.status.eliminated"), variant: "danger" }
        : { label: t("manager.status.inRound"), variant: "success" },
    ]
  }
}
