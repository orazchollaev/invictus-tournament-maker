import { onUnmounted, watchEffect } from "vue"
import { tournamentColorVars } from "@/shared/constants/tournamentColors"
import type { Tournament } from "@/domain/types/tournament"

/**
 * The tournament's colour variables, on the root while its page is open: the
 * score sheet and the live match are teleported out of the page.
 */
export function useTournamentColors(tournament: () => Tournament | undefined) {
  const { style } = document.documentElement
  let names: string[] = []

  function clear() {
    for (const name of names) style.removeProperty(name)
    names = []
  }

  watchEffect(() => {
    clear()
    const t = tournament()
    if (!t) return
    const vars = tournamentColorVars(t)
    names = Object.keys(vars)
    for (const [name, value] of Object.entries(vars)) style.setProperty(name, value)
  })
  onUnmounted(clear)
}
