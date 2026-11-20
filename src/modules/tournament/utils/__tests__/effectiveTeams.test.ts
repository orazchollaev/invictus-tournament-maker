import { afterEach, describe, expect, it } from "vitest"
import type { Tournament } from "@/modules/tournament/types"
import { createTournament, setPowerResolver } from "@/engine"
import { makeTeams } from "@/engine/__tests__/helpers"
import { effectiveTeams } from "../effectiveTeams"

afterEach(() => setPowerResolver(null))

describe("effectiveTeams", () => {
  it("bakes the tournament's adjustments and the power resolver into team power", () => {
    const teams = makeTeams(4)
    const t = createTournament("C", teams) as Tournament
    t.teamPowerAdjustments = { t1: -20 }
    setPowerResolver((team) => team.power - 10)

    const powers = effectiveTeams(t, teams).map((tm) => tm.power)
    expect(powers).toEqual([70, 85, 80, 75])
    expect(teams[0].power).toBe(100)
  })
})
