import { describe, expect, it, vi } from "vitest"
import { effectScope, nextTick, ref } from "vue"
import { useCollapseOnScroll } from "@/shared/composables/useCollapseOnScroll"

function setup() {
  let fire: (e: unknown) => void = () => {}
  const surface = {
    addEventListener: vi.fn((_: string, fn: typeof fire) => (fire = fn)),
    removeEventListener: vi.fn(),
    getBoundingClientRect: () => ({ top: 160 }),
  } as unknown as HTMLElement
  const tab = ref("a")
  const collapsed = effectScope().run(() => useCollapseOnScroll(ref(surface), () => tab.value))!
  return { collapsed, tab, scroll: (target: object) => fire({ target }) }
}
const panel = (scrollTop: number, scrollHeight = 2000) => ({
  scrollTop,
  scrollHeight,
  clientHeight: 600,
})

describe("useCollapseOnScroll", () => {
  it("folds on the way down and unfolds at the top of the same panel", () => {
    const { collapsed, scroll } = setup()
    const el = panel(10)
    scroll(el)
    expect(collapsed.value).toBe(true)
    scroll(panel(0, 600)) // a table moved sideways
    expect(collapsed.value).toBe(true)
    el.scrollTop = 0
    scroll(el)
    expect(collapsed.value).toBe(false)
  })

  it("stays open when the panel would no longer scroll without the header", () => {
    const { collapsed, scroll } = setup()
    scroll(panel(10, 700))
    expect(collapsed.value).toBe(false)
  })

  it("unfolds for another tab", async () => {
    const { collapsed, tab, scroll } = setup()
    scroll(panel(10))
    tab.value = "b"
    await nextTick()
    expect(collapsed.value).toBe(false)
  })
})
