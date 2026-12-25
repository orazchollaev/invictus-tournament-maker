import { describe, expect, it } from "vitest"
import { isWinterSeason } from "@/features/winter/composables/useWinter"

const on = (y: number, m: number, d: number) => isWinterSeason(new Date(y, m - 1, d, 12))

describe("isWinterSeason", () => {
  it("starts on 20 November", () => {
    expect(on(2026, 11, 19)).toBe(false)
    expect(on(2026, 11, 20)).toBe(true)
  })

  it("runs through December and the new year", () => {
    expect(on(2026, 12, 1)).toBe(true)
    expect(on(2026, 12, 31)).toBe(true)
    expect(on(2027, 1, 1)).toBe(true)
    expect(on(2027, 1, 9)).toBe(true)
  })

  it("is gone from 10 January", () => {
    expect(on(2027, 1, 10)).toBe(false)
    expect(on(2027, 1, 11)).toBe(false)
  })

  it("is off the rest of the year", () => {
    for (const month of [2, 3, 4, 5, 6, 7, 8, 9, 10]) expect(on(2027, month, 15)).toBe(false)
  })
})
