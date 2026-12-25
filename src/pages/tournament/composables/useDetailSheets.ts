import { onBeforeUnmount, ref, watch, type ComputedRef } from "vue"
import { useRoute, useRouter } from "vue-router"
import { hasOpenOverlay } from "@/shared/composables/useBackStack"
import type { Tournament } from "@/domain/types/tournament"
import { useTournamentEnd } from "./useTournamentEnd"

/** The sheets of the tournament page that open over it from the header menu. */
export type DetailSheet =
  "awards" | "calendar" | "transfers" | "share" | "prediction" | "managerPicker"

/** The awards follow the celebration, once the confetti has had its moment. */
const AWARDS_DELAY_MS = 1_500

/** Which sheet is open, and the ones that open by themselves. */
export function useDetailSheets(
  tournament: ComputedRef<Tournament | undefined>,
  isFinished: ComputedRef<boolean>
) {
  const route = useRoute()
  const router = useRouter()
  const { onTournamentFinished } = useTournamentEnd()

  const sheet = ref<DetailSheet | null>(null)

  /**
   * One auto-popup at a time: the review ask, support prompt or ad that closes a
   * season waits until the awards sheet (and the awards share it can lead to) is
   * closed or skipped, so it never lands on top of it.
   */
  let endPending = false
  function runTournamentEnd() {
    if (!endPending) return
    endPending = false
    onTournamentFinished()
  }
  watch(sheet, (open) => {
    if (open !== "awards" && open !== "share") runTournamentEnd()
  })
  onBeforeUnmount(runTournamentEnd)

  // Only the moment it flips to finished, not opening one that was already done,
  // nor switching to a finished season (the page is reused across ids).
  watch([() => tournament.value?.id, isFinished], ([id, done], [oldId, wasDone]) => {
    if (id !== oldId || !done || wasDone) return
    endPending = true
    // Something else already on screen keeps the awards for the header button
    // rather than stacking a second sheet on top of it.
    setTimeout(() => {
      if (tournament.value?.id === id && isFinished.value && !hasOpenOverlay())
        sheet.value = "awards"
      else runTournamentEnd()
    }, AWARDS_DELAY_MS)
  })

  // The page is reused across tournaments; what was open belonged to the last one.
  watch(
    () => route.params.id,
    () => (sheet.value = null)
  )

  // A new season that ran a transfer window arrives with `?transfers=1` (see
  // useTournamentDetail), which opens the sheet once and is then dropped, so
  // going back or reloading does not open it again.
  watch(
    () => route.query.transfers,
    (flag) => {
      if (flag !== "1") return
      sheet.value = "transfers"
      void router.replace({ query: {} })
    },
    { immediate: true }
  )

  return { sheet }
}
