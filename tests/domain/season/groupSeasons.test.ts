import { describe, expect, it } from "vitest"
import type { Tournament } from "@/domain/types/tournament"
import { groupSeasons } from "@/domain"

const tour = (id: string, name: string, season: number) =>
  ({ id, name, season, createdAt: 0 }) as Tournament

describe("groupSeasons", () => {
  it("makes one group per name, newest season first, and leaves the list as it was", () => {
    const list = [tour("a1", "A", 1), tour("b1", "B", 1), tour("a3", "A", 3), tour("a2", "A", 2)]
    const ids = groupSeasons(list).map((seasons) => seasons.map((s) => s.id))
    expect(ids).toEqual([["a3", "a2", "a1"], ["b1"]])
    expect(list.map((s) => s.id)).toEqual(["a1", "b1", "a3", "a2"])
  })
})
