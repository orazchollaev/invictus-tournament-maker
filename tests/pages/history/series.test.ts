import { describe, expect, it } from "vitest"
import type { Tournament } from "@/domain/types/tournament"
import { buildSeries } from "@/pages/history/utils/series"

const season = (name: string, n: number, winnerId: string | null) =>
  ({ id: `${name}${n}`, name, season: n, winnerId }) as Tournament

describe("buildSeries", () => {
  it("lists winners newest first, whatever order the seasons are stored in", () => {
    const [cup] = buildSeries(
      [season("Cup", 2, "b"), season("Cup", 3, "c"), season("Cup", 1, "a")],
      () => true
    )
    expect(cup.seasons).toBe(3)
    expect(cup.latest.season).toBe(3)
    expect(cup.champions).toEqual(["c", "b", "a"])
  })

  it("leaves out a season still being played, even with a winner set", () => {
    const [cup] = buildSeries([season("Cup", 1, "a"), season("Cup", 2, "b")], (t) => t.season === 1)
    expect(cup.latest.season).toBe(2)
    expect(cup.champions).toEqual(["a"])
  })

  it("keeps tournaments with different names apart", () => {
    expect(
      buildSeries([season("A", 1, null), season("B", 1, null)], () => false).map((s) => s.champions)
    ).toEqual([[], []])
  })
})
