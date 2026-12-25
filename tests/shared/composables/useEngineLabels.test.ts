import { describe, expect, it } from "vitest"
import { createEngineLabel } from "@/shared/composables/useEngineLabels"

const label = createEngineLabel((key, params) => `${key}${params?.n ?? ""}`)

describe("createEngineLabel", () => {
  it("translates numbered double-elimination rounds", () => {
    expect(label("Winners Round 2")).toBe("rounds.winnersRound2")
    expect(label("Losers Round 10")).toBe("rounds.losersRound10")
  })

  it("translates group names past Z", () => {
    const named = createEngineLabel((key, params) => `${key}:${params?.name ?? ""}`)
    expect(named("Group AB")).toBe("manualDraw.groupLabel:AB")
  })

  it("leaves a name it does not know as it is", () => {
    expect(label("Division 1")).toBe("Division 1")
  })
})
