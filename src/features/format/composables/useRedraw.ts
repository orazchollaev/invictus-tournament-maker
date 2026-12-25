import { useI18n } from "vue-i18n"
import { showConfirm } from "@/shared/composables/useDialog"
import { useTournamentStore } from "@/data/tournament/store"

/** Draws an existing tournament's fixture again, once the user has agreed to lose this one. */
export function useRedraw() {
  const { t } = useI18n()
  const store = useTournamentStore()

  return async function redraw(tournamentId: string, method: "random" | "seeded") {
    const ok = await showConfirm(t("tournament.settingsPage.drawMethod.redrawConfirm"), {
      confirmLabel: t("tournament.settingsPage.drawMethod.redrawConfirmLabel"),
    })
    if (ok) store.redrawTournament(tournamentId, method === "seeded")
  }
}
