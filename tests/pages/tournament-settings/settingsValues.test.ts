// tests/pages/tournament-settings/settingsValues.test.ts
import { describe, expect, it } from "vitest"
import { createLeague, createTournament, DEFAULT_TIEBREAKER } from "@/domain"
import { makeTeams } from "@tests/domain/helpers"
import { readSettings, sameSetting } from "@/pages/tournament-settings/utils/settingsValues"

describe("readSettings", () => {
  it("fills what a tournament never set with the app's defaults", () => {
    const values = readSettings(createLeague("Liga", makeTeams(4), 1, "double"))
    expect(values).toMatchObject({
      name: "Liga",
      leagueLegMode: "double",
      drawType: "random",
      winPoints: 3,
      tiebreaker: DEFAULT_TIEBREAKER,
      homeAdvantage: null,
      playoffEnabled: false,
    })
  })

  it("gives a round without its own leg mode the bracket's", () => {
    const cup = createTournament("Cup", makeTeams(8), {
      knockoutLegMode: "double",
      roundLegModes: { semifinal: "single" },
    })
    const { roundLegModes } = readSettings(cup)
    expect(roundLegModes.quarterfinal).toBe("double")
    expect(roundLegModes.semifinal).toBe("single")
  })

  it("hands out copies, so editing a draft never touches the tournament", () => {
    const cup = createTournament("Cup", makeTeams(4))
    readSettings(cup).teamIds.pop()
    expect(cup.teamIds).toHaveLength(4)
  })
})

describe("sameSetting", () => {
  it("ignores the order teams were picked in", () => {
    expect(sameSetting("teamIds", ["a", "b"], ["b", "a"])).toBe(true)
    expect(sameSetting("teamIds", ["a", "b"], ["a", "c"])).toBe(false)
  })

  it("compares lists and maps by content", () => {
    expect(sameSetting("tiebreaker", ["gd", "gf"], ["gd", "gf"])).toBe(true)
    expect(sameSetting("tiebreaker", ["gd", "gf"], ["gf", "gd"])).toBe(false)
    expect(sameSetting("teamPowerAdjustments", { a: 1 }, { a: 1 })).toBe(true)
    expect(sameSetting("teamPowerAdjustments", { a: 1 }, {})).toBe(false)
  })
})
