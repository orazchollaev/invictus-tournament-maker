import { createPinia, setActivePinia } from "pinia"
import { describe, expect, it } from "vitest"
import { FREE_LOOK } from "@/data/pro/constants"
import { needsDarkText } from "@/features/pro/utils/color"
import { useProStore } from "@/data/pro/store"
import { formatRemaining, lookNeedsPro, passActive } from "@/data/pro/proPass"

const HOUR = 3_600_000

describe("passActive", () => {
  const start = 1_000 * HOUR
  const end = start + 24 * HOUR

  it("runs from the moment it is earned until it ends", () => {
    expect(passActive(start, start, end)).toBe(true)
    expect(passActive(end - 1, start, end)).toBe(true)
    expect(passActive(end, start, end)).toBe(false)
  })

  it("is off when nothing was earned or the clock was set back", () => {
    expect(passActive(start, 0, 0)).toBe(false)
    expect(passActive(start - HOUR, start, end)).toBe(false)
  })
})

describe("formatRemaining", () => {
  it("reads as hours and minutes, rounded up", () => {
    expect(formatRemaining(24 * HOUR)).toBe("24:00")
    expect(formatRemaining(HOUR + 61_000)).toBe("1:02")
    expect(formatRemaining(1)).toBe("0:01")
    expect(formatRemaining(-5)).toBe("0:00")
  })
})

describe("activeFont", () => {
  it("lasts as long as the pass and comes back with the next one", () => {
    setActivePinia(createPinia())
    const pro = useProStore()
    pro.font = "nunito"
    expect(pro.activeFont).toBeNull()
    pro.grant(1)
    expect(pro.activeFont).toBe("nunito")
    pro.revoke()
    expect(pro.activeFont).toBeNull()
    expect(pro.font).toBe("nunito")
  })

  it("ignores a saved font the app no longer has", () => {
    setActivePinia(createPinia())
    const pro = useProStore()
    pro.grant(1)
    Reflect.set(pro, "font", "gone")
    expect(pro.activeFont).toBeNull()
  })
})

describe("lookNeedsPro", () => {
  it("leaves the standard image free", () => {
    expect(lookNeedsPro(FREE_LOOK)).toBe(false)
    expect(lookNeedsPro({ ...FREE_LOOK, signature: "  " })).toBe(false)
  })

  it("asks for Pro for a style, a photo or a name", () => {
    expect(lookNeedsPro({ ...FREE_LOOK, style: "neon" })).toBe(true)
    expect(lookNeedsPro({ ...FREE_LOOK, photo: "data:," })).toBe(true)
    expect(lookNeedsPro({ ...FREE_LOOK, signature: "Me" })).toBe(true)
  })
})

describe("needsDarkText", () => {
  it("picks the readable side", () => {
    expect(needsDarkText("#ffffff")).toBe(true)
    expect(needsDarkText("#f9c74f")).toBe(true)
    expect(needsDarkText("#0f172a")).toBe(false)
    expect(needsDarkText("#0b7264")).toBe(false)
  })
})
