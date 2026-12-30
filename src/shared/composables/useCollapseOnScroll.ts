import { onUnmounted, ref, watch, type Ref } from "vue"

/** Spare scroll that has to remain once the header is gone, so the panel can still be scrolled back. */
const SPARE_PX = 24

/**
 * Whether the header above `surface` should be folded away: true once a panel
 * inside it is scrolled down, false again back at the top. `tab` is the open
 * tab; a new one brings the header back, as it may not scroll at all.
 */
export function useCollapseOnScroll(surface: Ref<HTMLElement | null>, tab: () => unknown) {
  const collapsed = ref(false)
  let scroller: EventTarget | null = null

  function onScroll(e: Event) {
    const el = e.target as HTMLElement
    if (collapsed.value) {
      // Only the panel that folded it: a table scrolled sideways also reports 0.
      if (el === scroller && el.scrollTop <= 0) collapsed.value = false
      return
    }
    if (el.scrollTop <= 0) return
    // Folding the header makes the panel taller by up to what is above it. With
    // less than that to scroll, it would jump to the top and unfold it again.
    const above = surface.value?.getBoundingClientRect().top ?? 0
    if (el.scrollHeight - el.clientHeight < above + SPARE_PX) return
    scroller = el
    collapsed.value = true
  }

  // Captured, because scroll events do not bubble.
  const options = { capture: true, passive: true }
  watch(
    surface,
    (el, previous) => {
      previous?.removeEventListener("scroll", onScroll, options)
      el?.addEventListener("scroll", onScroll, options)
    },
    { immediate: true }
  )
  watch(tab, () => (collapsed.value = false))
  onUnmounted(() => surface.value?.removeEventListener("scroll", onScroll, options))

  return collapsed
}
