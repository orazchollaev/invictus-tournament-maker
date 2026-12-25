// tests/domain/simulation/monteCarlo.test.ts
import { describe, expect, it } from "vitest"
import type { Tournament } from "@/domain/types/tournament"
import { createLeague, createTournament } from "@/domain/formats/tournament"
import { runMonteCarloSimulations } from "@/domain/simulation/monteCarlo"
import { getWinnerId } from "@/domain/formats/bracket"
import { makeTeams, playLeagueByPower } from "@tests/domain/helpers"

const RUNS = 40
const run = (t: Tournament, teams: ReturnType<typeof makeTeams>, fromCurrent = false) =>
  runMonteCarloSimulations(t, teams, RUNS, () => {}, { cancelled: false }, { fromCurrent })

describe("runMonteCarloSimulations", () => {
  it("counts every semifinalist as top four in a four-team bracket", async () => {
    const teams = makeTeams(4)
    const t = createTournament("Mini", teams) as Tournament
    const result = await run(t, teams)
    expect(result!.teamStats.every((s) => s.top4 === RUNS)).toBe(true)
  })

  it("counts how far each team got, round by round", async () => {
    const teams = makeTeams(8)
    const t = createTournament("Eight", teams) as Tournament
    const result = (await run(t, teams))!
    for (const s of result.teamStats) {
      // [final, semifinal, quarterfinal]: everyone starts in the quarterfinals.
      expect(s.reach).toHaveLength(3)
      expect(s.reach[2]).toBe(RUNS)
      expect(s.reach[1]).toBeGreaterThanOrEqual(s.reach[0])
      expect(s.reach[0]).toBeGreaterThanOrEqual(s.wins)
    }
    const finalists = result.teamStats.reduce((sum, s) => sum + s.reach[0], 0)
    const semifinalists = result.teamStats.reduce((sum, s) => sum + s.reach[1], 0)
    expect(finalists).toBe(2 * RUNS)
    expect(semifinalists).toBe(4 * RUNS)
  })

  it("lists the most common finals, adding up to every run", async () => {
    const teams = makeTeams(8)
    const t = createTournament("Eight", teams) as Tournament
    const result = (await run(t, teams))!
    expect(result.finals.length).toBeGreaterThan(0)
    expect(result.finals.length).toBeLessThanOrEqual(10)
    for (let i = 1; i < result.finals.length; i++) {
      expect(result.finals[i - 1].count).toBeGreaterThanOrEqual(result.finals[i].count)
    }
    const counted = result.finals.reduce((sum, f) => sum + f.count, 0)
    expect(counted).toBeLessThanOrEqual(RUNS)
  })

  it("keeps played results when run from the current state", async () => {
    const teams = makeTeams(4)
    const t = createTournament("Mini", teams) as Tournament
    const semi = t.rounds[0].matches[0]
    semi.result = { home: 0, away: 3 }
    const through = getWinnerId(semi)!
    const out = semi.homeId!

    const fromHere = (await run(t, teams, true))!
    expect(fromHere.fromCurrent).toBe(true)
    expect(fromHere.teamStats.find((s) => s.teamId === through)!.reach[0]).toBe(RUNS)
    expect(fromHere.teamStats.find((s) => s.teamId === out)!.reach[0]).toBe(0)
    // The real tournament is untouched.
    expect(t.rounds[1].matches[0].result).toBeNull()

    const fromScratch = (await run(t, teams))!
    expect(fromScratch.fromCurrent).toBe(false)
    expect(fromScratch.teamStats.find((s) => s.teamId === out)!.reach[0]).toBeGreaterThan(0)
  })

  it("records every league finishing place, and a finished table never moves", async () => {
    const teams = makeTeams(4)
    const t = createLeague("League", teams) as Tournament
    const open = (await run(t, teams))!
    for (const s of open.teamStats) {
      expect(s.positions).toHaveLength(4)
      expect(s.positions.reduce((a, b) => a + b, 0)).toBe(RUNS)
    }

    playLeagueByPower(t, teams)
    const done = (await run(t, teams, true))!
    const leader = t.league!.standings[0].teamId
    expect(done.teamStats.find((s) => s.teamId === leader)!.positions[0]).toBe(RUNS)
    expect(done.teamStats.find((s) => s.teamId === leader)!.wins).toBe(RUNS)
  })
})
