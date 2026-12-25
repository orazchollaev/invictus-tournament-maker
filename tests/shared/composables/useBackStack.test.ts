import { describe, expect, it, vi } from "vitest"
import { handleBackButton, pushBackHandler } from "@/shared/composables/useBackStack"

describe("back stack", () => {
  it("closes the top overlay first and reports when nothing is open", () => {
    const outer = vi.fn()
    const inner = vi.fn()
    const releaseOuter = pushBackHandler(outer)
    const releaseInner = pushBackHandler(inner)

    expect(handleBackButton()).toBe(true)
    expect(inner).toHaveBeenCalledOnce()
    expect(outer).not.toHaveBeenCalled()

    releaseInner()
    expect(handleBackButton()).toBe(true)
    expect(outer).toHaveBeenCalledOnce()

    releaseOuter()
    expect(handleBackButton()).toBe(false)
  })
})
