import { describe, expect, it } from "vitest"
import { splitIntoZones } from "@/features/standings/utils/standingsZones"

const up = { fromRank: 1, toRank: 2, kind: "up" as const, label: "Up" }
const down = { fromRank: 5, toRank: 6, kind: "down" as const, label: "Down" }

describe("splitIntoZones", () => {
  it("fills the places nobody claims with a nameless zone", () => {
    expect(splitIntoZones(6, [down, up])).toEqual([
      up,
      { fromRank: 3, toRank: 4, kind: null, label: "" },
      down,
    ])
  })

  it("gives a place claimed twice to the first zone", () => {
    const wide = { ...up, toRank: 6 }
    expect(splitIntoZones(6, [down, wide])).toEqual([{ ...wide, toRank: 4 }, down])
  })

  it("never reaches past the table", () => {
    expect(splitIntoZones(1, [up])).toEqual([{ ...up, toRank: 1 }])
    expect(splitIntoZones(0, [up])).toEqual([])
  })
})
