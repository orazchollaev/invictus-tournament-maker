import { describe, expect, it } from "vitest"
import type { Tournament } from "@/domain/types/tournament"
import { makeTeams } from "@tests/domain/helpers"
import { allMatches } from "@/domain/core/matchIterator"
import { createLeague, createMultiTierLeague, createTournament } from "@/domain/formats/tournament"
import {
  clearFixtureResult,
  fixtureRefOf,
  setFixtureResult,
  sidesOf,
  simulateMatchday,
  simulateStage,
} from "@/domain/phases/stages"

const teams = makeTeams(8)

function pyramid(): Tournament {
  return createMultiTierLeague(
    "P",
    [
      { name: "D1", teams: teams.slice(0, 4) },
      { name: "D2", teams: teams.slice(4) },
    ],
    1,
    "single",
    1
  )
}

describe("a league stage of a pyramid", () => {
  it("means every division when none is named", () => {
    const t = pyramid()
    simulateStage(t, { kind: "league" }, teams)
    for (const tier of t.tiers!)
      expect(tier.league.standings.every((r) => r.played === 3)).toBe(true)
    expect(t.winnerId).toBe(t.tiers![0].league.standings[0].teamId)
  })

  it("means only the division that is named", () => {
    const t = pyramid()
    simulateStage(t, { kind: "league", tierIdx: 1 }, teams)
    expect(t.tiers![0].league.standings.every((r) => r.played === 0)).toBe(true)
    expect(t.tiers![1].league.standings.every((r) => r.played === 3)).toBe(true)
    expect(t.winnerId).toBeNull()
  })
})

describe("a knockout round", () => {
  it("leaves the managed side's own tie to the user", () => {
    const t = createTournament("Cup", teams) as Tournament
    const own = t.rounds[0].matches[2]
    t.manager = { teamId: own.homeId!, formation: "4-4-2", style: "balanced", startedAt: 0 }
    simulateMatchday(t, { kind: "knockout", roundIdx: 0 }, teams)
    expect(t.rounds[0].matches.map((m) => m.result !== null)).toEqual([true, true, false, true])
  })
})

describe("a fixture reference", () => {
  it("leads back to the match it was made from", () => {
    for (const t of [pyramid(), createLeague("L", teams), createTournament("C", teams)]) {
      for (const entry of allMatches(t as Tournament)) {
        const ref = fixtureRefOf(t as Tournament, entry)!
        expect(sidesOf(t as Tournament, ref)).toEqual([entry.match.homeId, entry.match.awayId])
      }
    }
  })

  it("is null once its phase is gone", () => {
    const t = pyramid()
    const [entry] = allMatches(t)
    const gone = { ...entry, source: { ...entry.source, phaseId: "ghost" } }
    expect(fixtureRefOf(t, gone)).toBeNull()
  })

  it("touches nothing when it points at a phase that is not there", () => {
    const t = pyramid()
    const before = JSON.stringify(t)
    const ref = { kind: "league", phaseId: "ghost", matchdayIdx: 0, matchIdx: 0 } as const
    setFixtureResult(t, ref, { home: 1, away: 0 }, teams)
    clearFixtureResult(t, ref, teams)
    expect(JSON.stringify(t)).toBe(before)
  })
})
