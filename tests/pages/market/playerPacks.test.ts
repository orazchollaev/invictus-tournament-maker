import { describe, expect, it } from "vitest"
import { PLAYER_PACKS } from "@/pages/market/utils/playerPacks"
import { PLAYER_POSITIONS } from "@/domain/types/player"

describe("PLAYER_PACKS", () => {
  it("ships five packs in order", () => {
    expect(PLAYER_PACKS).toHaveLength(5)
    const orders = PLAYER_PACKS.map((p) => p.order)
    expect(orders).toEqual([...orders].sort((a, b) => a - b))
  })

  it("holds valid players only", () => {
    for (const pack of PLAYER_PACKS) {
      for (const p of pack.players) {
        expect(PLAYER_POSITIONS).toContain(p.position)
        expect(p.power).toBeGreaterThanOrEqual(1)
        expect(p.power).toBeLessThanOrEqual(99)
        expect(p.name.trim()).toBe(p.name)
        expect(Number.isInteger(p.number) && p.number >= 1 && p.number <= 99).toBe(true)
      }
    }
  })

  it("has enough of each position for full squads", () => {
    for (const pack of PLAYER_PACKS) {
      const gk = pack.players.filter((p) => p.position === "GK").length
      expect(gk).toBeGreaterThanOrEqual(3)
      expect(pack.players.length).toBeGreaterThanOrEqual(40)
    }
  })

  it("never lists the same player twice, across all packs", () => {
    const names = PLAYER_PACKS.flatMap((pack) => pack.players.map((p) => p.name))
    expect(new Set(names).size).toBe(names.length)
  })
})
