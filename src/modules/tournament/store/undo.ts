// modules/tournament/store/undo.ts
//
// One step of undo, for simulations only: "Simulate all" sits one tap away
// in the ⋯ menu, and before this the only way back from a mistaken tap was
// resetting the whole tournament.
//
// Before a simulation commits, the tournament as it stood is kept here.
// Any other change to that tournament — a typed result, a draw, a settings
// edit — drops it, so an undo never rolls back something the user did by
// hand after the simulation. Match reports arriving later from the stats
// worker go through `mutate` directly, not through an action, and leave it
// alone. Memory only: an undo does not survive a restart.
import { reactive, toRaw, type Ref } from "vue"
import type { Tournament } from "@/domain/types/tournament"
import { SIMULATION_ACTIONS } from "./actionNames"
import { clonePlain } from "./draft"

const UNDOABLE_ACTIONS = new Set([...SIMULATION_ACTIONS, "simulateTournament"])

export function useUndo(library: {
  tournaments: Ref<Tournament[]>
  revision: (id: string) => number
}) {
  const undoSnapshots = new Map<string, Tournament>()
  const undoReady = reactive(new Set<string>())

  function dropUndo(id: string) {
    undoSnapshots.delete(id)
    undoReady.delete(id)
  }

  /** Run a top-level action, keeping or dropping the undo step depending on what it was. */
  function trackUndo<T>(name: string, id: unknown, run: () => T): T {
    if (typeof id !== "string") return run()
    const before = library.revision(id)
    const live = UNDOABLE_ACTIONS.has(name)
      ? library.tournaments.value.find((x) => x.id === id)
      : null
    const snapshot = live ? clonePlain(toRaw(live)) : null
    const out = run()
    if (library.revision(id) !== before) {
      if (snapshot) {
        undoSnapshots.set(id, snapshot)
        undoReady.add(id)
      } else {
        dropUndo(id)
      }
    }
    return out
  }

  function canUndo(id: string): boolean {
    return undoReady.has(id)
  }

  /** The snapshot to go back to, which this gives up. */
  function takeUndo(id: string): Tournament | undefined {
    const snapshot = undoSnapshots.get(id)
    dropUndo(id)
    return snapshot
  }

  return { trackUndo, dropUndo, canUndo, takeUndo }
}
