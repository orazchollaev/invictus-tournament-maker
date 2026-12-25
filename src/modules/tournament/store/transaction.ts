// modules/tournament/store/transaction.ts
//
// Running an action against a plain copy of the tournament it changes, and
// writing the difference back in one pass. See ./draft.ts for why.
import { toRaw, type Ref } from "vue"
import type { Tournament } from "@/domain/types/tournament"
import { clonePlain, patchInto } from "./draft"

export type Mutate = <T>(id: unknown, fn: () => T) => T

export function useTransaction(tournaments: Ref<Tournament[]>, touch: (id: string) => void) {
  /**
   * The list every action reads. Outside an action it is `tournaments`
   * itself. Inside one it is a copy of the list in which the tournament being
   * changed is replaced by its draft -- a plain deep copy the engine can
   * mutate at full speed. When the outermost action returns, the draft's
   * differences are written back through the reactive object in one pass
   * (see `mutate` and ./draft.ts).
   */
  let workingList: Tournament[] | null = null
  const working = {
    get value(): Tournament[] {
      return workingList ?? tournaments.value
    },
    set value(list: Tournament[]) {
      if (workingList) workingList = list
      else tournaments.value = list
    },
  } as Ref<Tournament[]>

  /**
   * Run `fn` against a draft of tournament `id`, then commit the draft.
   * Nested calls (an action dispatching to another) share the outer draft.
   * A throw discards the draft, so a half-finished action leaves nothing
   * behind.
   */
  function mutate<T>(id: unknown, fn: () => T): T {
    if (workingList || typeof id !== "string") return fn()
    const list = tournaments.value
    const idx = list.findIndex((x) => x.id === id)
    if (idx < 0) return fn()

    const live = list[idx]
    const base = toRaw(live)
    const draft = clonePlain(base)
    const draftList = [...list]
    draftList[idx] = draft
    workingList = draftList

    let result: T
    let finalList: Tournament[]
    try {
      result = fn()
    } finally {
      // Read before clearing: an action may have replaced the list itself.
      finalList = workingList
      workingList = null
    }

    if (patchInto(live, base, draft)) {
      touch(id)
    }

    // An action that added or removed a tournament changed the list too.
    const nextList = finalList.map((x) => (x === draft ? live : x))
    if (nextList.length !== list.length || nextList.some((x, i) => toRaw(x) !== toRaw(list[i]))) {
      tournaments.value = nextList
    }
    return result
  }

  /** Whether an action is running, so anything it calls is part of that action. */
  const isOpen = () => workingList !== null

  return { working, mutate, isOpen }
}
