import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { effectScope, nextTick, ref } from "vue"
import { useRevealOnScroll } from "@/shared/composables/useRevealOnScroll"

type Callback = (entries: { isIntersecting: boolean }[]) => void
let live: Callback[] = []

class FakeObserver {
  constructor(private cb: Callback) {}
  observe() {
    live.push(this.cb)
  }
  disconnect() {
    live = live.filter((cb) => cb !== this.cb)
  }
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const element = { parentElement: null } as HTMLElement

async function reach(isIntersecting = true) {
  for (const cb of [...live]) cb([{ isIntersecting }])
  await nextTick()
}

describe("useRevealOnScroll", () => {
  beforeEach(() => {
    live = []
    vi.stubGlobal("IntersectionObserver", FakeObserver)
  })
  afterEach(() => vi.unstubAllGlobals())

  it("adds a page each time the end comes near, and stops at the end", async () => {
    const scope = effectScope()
    const sentinel = ref<HTMLElement | null>(null)
    const { shown } = scope.run(() => useRevealOnScroll(sentinel, () => range(25), 10))!
    expect(shown.value).toHaveLength(10)

    sentinel.value = element
    await nextTick()
    await reach(false)
    expect(shown.value).toHaveLength(10)

    await reach()
    expect(shown.value).toHaveLength(20)
    await reach()
    expect(shown.value).toEqual(range(25))
    expect(live).toHaveLength(0)
    scope.stop()
  })

  it("watches again when a list that fitted grows", async () => {
    const items = ref(range(5))
    const scope = effectScope()
    const sentinel = ref<HTMLElement | null>(null)
    const { shown } = scope.run(() => useRevealOnScroll(sentinel, () => items.value, 10))!
    sentinel.value = element
    await nextTick()
    expect(live).toHaveLength(0)

    items.value = range(15)
    await nextTick()
    await reach()
    expect(shown.value).toHaveLength(15)
    scope.stop()
  })

  it("stops watching with its scope", async () => {
    const scope = effectScope()
    const sentinel = ref<HTMLElement | null>(null)
    scope.run(() => useRevealOnScroll(sentinel, () => range(25), 10))!
    sentinel.value = element
    await nextTick()
    expect(live).toHaveLength(1)
    scope.stop()
    expect(live).toHaveLength(0)
  })
})
