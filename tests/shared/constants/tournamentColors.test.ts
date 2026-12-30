import { describe, expect, it } from "vitest"
import { contrast } from "@/domain/crest/color"
import {
  TOURNAMENT_COLORS,
  storedColor,
  teamColorVars,
  tournamentColor,
  tournamentColorVars,
} from "@/shared/constants/tournamentColors"

describe("tournament colours", () => {
  it.each(TOURNAMENT_COLORS)("$color keeps its text readable", ({ color }) => {
    const vars = tournamentColorVars({ name: "", color })
    expect(contrast(vars["--t-color"], vars["--t-ink"])).toBeGreaterThanOrEqual(4.5)
    expect(contrast(vars["--t-accent"], vars["--t-accent-ink"])).toBeGreaterThanOrEqual(4.5)
    expect(contrast(vars["--t-color"], vars["--t-accent"])).toBeGreaterThanOrEqual(3)
  })

  it("reads on any team colour, and survives one that is not a colour", () => {
    for (const color of ["#ffffff", "#000000", "#ffd700", "#e30613", "#808080"]) {
      const vars = teamColorVars({ color })
      expect(vars["--t-color"]).toBe(color)
      expect(contrast(color, vars["--t-ink"])).toBeGreaterThanOrEqual(4)
    }
    expect(teamColorVars({ color: "red" })).toEqual(teamColorVars())
  })

  it("keeps a picked second colour", () => {
    const pair = { color: "#1f4e9e", accent: "#ff00aa" }
    expect(tournamentColor({ name: "Cup", color: storedColor(pair) })).toEqual(pair)
  })

  it("uses the picked colour, else one fixed by the name", () => {
    expect(tournamentColor({ name: "Cup", color: "#1f4e9e" }).color).toBe("#1f4e9e")
    expect(tournamentColor({ name: "Cup", color: "#123456" })).toEqual({
      color: "#123456",
      accent: "#ffffff",
    })
    expect(tournamentColor({ name: "Cup" })).toBe(tournamentColor({ name: "Cup", color: "red" }))
  })
})
