// tests/data/settings/store.test.ts
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createPinia, setActivePinia } from "pinia"

const root = {
  setAttribute: vi.fn(),
  style: { setProperty: vi.fn(), removeProperty: vi.fn() },
}
vi.stubGlobal("document", { documentElement: root, addEventListener: vi.fn() })
vi.stubGlobal("window", { addEventListener: vi.fn() })

const { useSettingsStore } = await import("@/data/settings/store")
const { defaultSettings } = await import("@/data/settings/defaults")

beforeEach(() => {
  setActivePinia(createPinia())
})

describe("settings", () => {
  it("starts from the defaults", () => {
    expect(useSettingsStore().$state).toEqual(defaultSettings())
  })

  it("puts every setting back on a reset", () => {
    const settings = useSettingsStore()
    settings.theme = "light"
    settings.homeAdvantage = 12
    settings.tiebreaker = ["gf"]
    settings.phasesGuideSeen = true
    for (const type of ["goal", "sub"] as const) settings.liveEventFilter[type] = false

    settings.resetAll()

    expect(settings.$state).toEqual(defaultSettings())
  })

  /** The first-launch walkthrough must not come back. */
  it("remembers across a reset that the onboarding was seen", () => {
    const settings = useSettingsStore()
    settings.onboardingSeen = true
    settings.resetAll()
    expect(settings.onboardingSeen).toBe(true)
  })
})
