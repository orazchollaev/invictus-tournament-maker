import { computed, inject, provide, type ComputedRef, type InjectionKey } from "vue"

const KEY: InjectionKey<ComputedRef<boolean>> = Symbol("bracketLocked")

/** Makes every card of a bracket read-only while `locked` holds. */
export function provideBracketLock(locked: () => boolean) {
  provide(KEY, computed(locked))
}

/** False for a bracket nothing has been drawn from. */
export function useBracketLock(): ComputedRef<boolean> {
  return inject(
    KEY,
    computed(() => false),
    false
  )
}
