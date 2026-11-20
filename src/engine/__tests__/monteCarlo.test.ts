// engine/__tests__/monteCarlo.test.ts
import { describe, expect, it } from "vitest"
import type { Tournament } from "@/modules/tournament/types"
import { createTournament } from "../tournament"
import { runMonteCarloSimulations } from "../monteCarlo"
import { makeTeams } from "./helpers"

describe("runMonteCarloSimulations", () => {
  it("counts every semifinalist as top four in a four-team bracket", async () => {
    const teams = makeTeams(4)
    const t = createTournament("Mini", teams) as Tournament
    const result = await runMonteCarloSimulations(t, teams, 20, () => {}, { cancelled: false })
    expect(result!.teamStats.every((s) => s.top4 === 20)).toBe(true)
  })
})
