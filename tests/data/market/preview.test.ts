import { describe, expect, it } from "vitest"
import { MARKET_LIMITS } from "@/data/market/constants"
import { decodePreview, encodePreview } from "@/data/market/preview"
import type { MarketTeam } from "@/data/market/types"

const team = (id: string, extra: Partial<MarketTeam> = {}): MarketTeam => ({
  id,
  name: `Team ${id}`,
  color: "#112233",
  power: 70,
  ...extra,
})

describe("listing preview", () => {
  it("carries the first three teams with their flag or picture", () => {
    const img = "data:image/webp;base64,AAAA"
    const teams = [team("a", { flag: "tr" }), team("b", { img }), team("c"), team("d")]
    expect(decodePreview(encodePreview(teams))).toEqual(teams.slice(0, 3))
  })

  it("fits the limit with three of the largest pictures", () => {
    const prefix = "data:image/webp;base64,"
    const img = prefix + "A".repeat(MARKET_LIMITS.maxImageChars - prefix.length)
    const long = {
      img,
      name: "n".repeat(MARKET_LIMITS.maxName),
      abbr: "ABCDEFG",
      flag: "f".repeat(32),
    }
    const teams = ["a", "b", "c"].map((id) => team(id.repeat(64), long))
    expect(encodePreview(teams).length).toBeLessThanOrEqual(MARKET_LIMITS.maxPreviewChars)
    expect(decodePreview(encodePreview(teams))).toHaveLength(3)
  })

  it("drops what cannot be trusted instead of throwing", () => {
    for (const raw of [
      undefined,
      42,
      "not json",
      "{}",
      "x".repeat(MARKET_LIMITS.maxPreviewChars + 1),
    ])
      expect(decodePreview(raw)).toEqual([])
    const bad = { ...team("a"), color: "red;background:url(x)" }
    expect(decodePreview(JSON.stringify([bad, null, team("b")]))).toEqual([team("b")])
  })
})
