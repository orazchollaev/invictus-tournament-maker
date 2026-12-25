import { computed, onScopeDispose, ref, watch, type Ref } from "vue"

/** How far below the visible part rows are added, so scrolling rarely meets the end. */
const LOOKAHEAD_PX = 800

function scrollParent(el: HTMLElement): HTMLElement | null {
  let node = el.parentElement
  while (node) {
    const { overflowY } = getComputedStyle(node)
    if (overflowY === "auto" || overflowY === "scroll") return node
    node = node.parentElement
  }
  return null
}

/**
 * Renders a long list a page at a time, adding rows as the user nears the end.
 *
 * Unlike `useProgressiveCount`, which works through the whole list when idle,
 * rows nobody scrolls to are never mounted: an archive of thousands of players
 * otherwise froze the page for seconds and left it blank. Put `sentinel` on an
 * empty element right after the list.
 */
export function useRevealOnScroll<T>(
  sentinel: Ref<HTMLElement | null>,
  items: () => readonly T[],
  step: number
) {
  const limit = ref(step)

  const shown = computed(() => items().slice(0, limit.value))
  const hasMore = computed(() => limit.value < items().length)

  let observer: IntersectionObserver | null = null

  function disconnect() {
    observer?.disconnect()
    observer = null
  }

  // Observed afresh after every page: an observer only reports a change, and a
  // sentinel still in range after one page would otherwise never fire again.
  watch(
    [sentinel, limit, hasMore],
    ([el]) => {
      disconnect()
      if (!el || !hasMore.value) return
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) limit.value += step
        },
        { root: scrollParent(el), rootMargin: `0px 0px ${LOOKAHEAD_PX}px 0px` }
      )
      observer.observe(el)
    },
    { flush: "post" }
  )

  onScopeDispose(disconnect)

  return { shown }
}
