import { onUnmounted, watch, type WatchSource } from "vue"

/**
 * What the Android back button closes first. Every overlay that is open — a
 * drawer, a sheet, the confirm dialog, a menu or a select list — sits on this
 * stack with the function that closes it, and the back button closes the top
 * one instead of leaving the page (or the app) underneath it.
 *
 * The shared wrappers in `@/components/ui` register themselves, so a feature
 * gets this for free by using them.
 */
const stack: { close: () => void }[] = []

/** Puts an overlay on the stack; the returned function takes it off again. */
export function pushBackHandler(close: () => void): () => void {
  const entry = { close }
  stack.push(entry)
  return () => {
    const at = stack.lastIndexOf(entry)
    if (at >= 0) stack.splice(at, 1)
  }
}

/**
 * Whether any overlay is open, so a prompt that pops up on its own can wait its
 * turn instead of landing on top of one.
 */
export function hasOpenOverlay(): boolean {
  return stack.length > 0
}

/**
 * Closes the top overlay. False when nothing is open, which leaves the back
 * button to navigate as usual.
 */
export function handleBackButton(): boolean {
  const top = stack[stack.length - 1]
  if (!top) return false
  top.close()
  return true
}

/**
 * Keeps an overlay on the stack while `open` is true (or for the component's
 * whole life when no source is given — a drawer that is mounted only while
 * it shows).
 */
export function useBackHandler(close: () => void, open?: WatchSource<boolean>) {
  let release: (() => void) | null = null
  const set = (on: boolean) => {
    if (on && !release) release = pushBackHandler(close)
    else if (!on && release) {
      release()
      release = null
    }
  }
  if (open) watch(open, set, { immediate: true })
  else set(true)
  onUnmounted(() => set(false))
}
