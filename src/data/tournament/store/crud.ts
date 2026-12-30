// data/tournament/store/crud.ts
//
// The tournament list itself: find, rename, reset, delete. Making one is in
// ./create.ts and ./seasons.ts.
import type { Ref } from "vue"
import type { Tournament } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import { isFinished, resetTournamentResults } from "@/domain"
import { dropSimResult } from "@/data/tournament/simulationCache"

export function useCrudActions(
  tournaments: Ref<Tournament[]>,
  active: Ref<string | null>,
  getTeams: () => Team[],
  /**
   * Called for every tournament an action changed besides the one it was
   * called on. The store only tracks (and so only persists) that one, so a
   * change reaching further has to say so.
   */
  touchedOther: (id: string) => void = () => {}
) {
  function renameTournament(tournamentId: string, newName: string) {
    const trimmed = newName.trim()
    if (!trimmed) return
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t) return
    const oldName = t.name
    const touched = new Set<string>()
    for (const tr of tournaments.value) {
      if (tr.name === oldName) {
        tr.name = trimmed
        touched.add(tr.id)
      }
      // Links name their source competition, so they follow it to its new name.
      tr.links?.forEach((l) => {
        if (l.source !== oldName) return
        l.source = trimmed
        touched.add(tr.id)
      })
    }
    touched.delete(tournamentId)
    touched.forEach(touchedOther)
  }

  /** The colour belongs to the competition, so every season of it changes. */
  function setTournamentColor(tournamentId: string, color: string) {
    const name = getById(tournamentId)?.name
    if (name === undefined) return
    for (const tr of tournaments.value) {
      if (tr.name !== name || tr.color === color) continue
      tr.color = color
      if (tr.id !== tournamentId) touchedOther(tr.id)
    }
  }

  function remove(id: string) {
    tournaments.value = tournaments.value.filter((t) => t.id !== id)
    if (active.value === id) active.value = tournaments.value[0]?.id ?? null
    // Nothing else ever frees a parked Monte Carlo run, and a new tournament
    // could be handed the same id only by reusing it — either way it is not
    // this tournament's result any more.
    dropSimResult(id)
  }

  function getById(id: string) {
    return tournaments.value.find((t) => t.id === id)
  }

  function resetResults(tournamentId: string) {
    const t = getById(tournamentId)
    if (t) resetTournamentResults(t, getTeams())
  }

  function isTournamentFinished(tournamentId: string): boolean {
    const t = getById(tournamentId)
    return !!t && isFinished(t)
  }

  return {
    renameTournament,
    setTournamentColor,
    remove,
    getById,
    resetResults,
    isTournamentFinished,
  }
}
