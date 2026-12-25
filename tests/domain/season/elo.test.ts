// tests/domain/season/elo.test.ts
import { describe, expect, it } from "vitest"
import type { Tournament } from "@/domain/types/tournament"
import {
  computeEloRatings,
  dynamicPower,
  eloDelta,
  expectedScore,
  goalFactor,
  seedRating,
  ELO_K,
} from "@/domain/season/elo"
import { createLeague } from "@/domain/formats/tournament"
import { makeTeams } from "@tests/domain/helpers"

function leagueWith(results: [string, string, number, number][], createdAt = 1): Tournament {
  const teams = makeTeams(4)
  const t = createLeague("L", teams)
  t.createdAt = createdAt
  const all = t.league!.matchdays.flatMap((md) => md.matches)
  for (const [h, a, hg, ag] of results) {
    // A single round robin holds each pair once, either way round.
    const m = all.find(
      (x) => (x.homeId === h && x.awayId === a) || (x.homeId === a && x.awayId === h)
    )!
    if (m.homeId !== h) {
      m.homeId = h
      m.awayId = a
    }
    m.result = { home: hg, away: ag }
  }
  return t
}

describe("elo formula", () => {
  it("seeds from power and expects even sides to split points", () => {
    expect(seedRating(50)).toBe(1500)
    expect(expectedScore(1500, 1500)).toBeCloseTo(0.5)
    expect(expectedScore(1500, 1500, 60)).toBeGreaterThan(0.5)
  })

  it("grows with the margin of victory", () => {
    expect(goalFactor(1)).toBe(1)
    expect(goalFactor(2)).toBe(1.5)
    expect(goalFactor(4)).toBeCloseTo(15 / 8)
  })

  it("pays a neutral win between equals half of K", () => {
    expect(eloDelta(1500, 1500, 1, 0, { neutral: true })).toBeCloseTo(ELO_K / 2)
    expect(eloDelta(1500, 1500, 2, 2, { neutral: true })).toBeCloseTo(0)
    // Kicks count as a draw, whatever the shootout said.
    expect(eloDelta(1500, 1500, 1, 1, { neutral: true, shootout: true })).toBeCloseTo(0)
  })

  it("rewards an underdog's win more than a favourite's", () => {
    const upset = eloDelta(1400, 1700, 1, 0, { neutral: true })
    const expected = eloDelta(1700, 1400, 1, 0, { neutral: true })
    expect(upset).toBeGreaterThan(expected)
  })
})

describe("computeEloRatings", () => {
  const teams = makeTeams(4)

  it("leaves teams that have not played on their seed", () => {
    const table = computeEloRatings([], teams)
    expect(table.get("t1")!.rating).toBe(seedRating(teams[0].power))
    expect(table.get("t1")!.played).toBe(0)
  })

  it("is zero-sum and records each change in the history", () => {
    const table = computeEloRatings([leagueWith([["t4", "t1", 3, 0]])], teams)
    const total = [...table.values()].reduce((n, r) => n + r.rating - r.seed, 0)
    expect(total).toBeCloseTo(0)
    expect(table.get("t4")!.rating).toBeGreaterThan(table.get("t4")!.seed)
    expect(table.get("t4")!.history).toHaveLength(1)
    expect(table.get("t4")!.history[0]).toMatchObject({ opponentId: "t1", goalsFor: 3 })
  })

  it("replays from history, so an edited or cleared result never double-counts", () => {
    const t = leagueWith([["t4", "t1", 3, 0]])
    computeEloRatings([t], teams)
    const m = t.league!.matchdays.flatMap((md) => md.matches).find((x) => x.result)!
    m.result = { home: 0, away: 1 }
    const edited = computeEloRatings([t], teams)
    const fresh = computeEloRatings([leagueWith([["t4", "t1", 0, 1]])], teams)
    expect(edited.get("t4")!.rating).toBeCloseTo(fresh.get("t4")!.rating)
    m.result = null
    const cleared = computeEloRatings([t], teams)
    expect(cleared.get("t4")!.rating).toBe(cleared.get("t4")!.seed)
  })

  it("carries ratings across tournaments, oldest first", () => {
    const later = leagueWith([["t1", "t2", 1, 0]], 20)
    const earlier = leagueWith([["t4", "t1", 2, 0]], 10)
    const table = computeEloRatings([later, earlier], teams)
    const hist = table.get("t1")!.history
    expect(hist.map((h) => h.opponentId)).toEqual(["t4", "t2"])
  })

  it("moves dynamic power by a tenth of the rating shift, within 1-100", () => {
    const table = computeEloRatings([leagueWith([["t4", "t1", 5, 0]])], teams)
    const row = table.get("t4")!
    expect(dynamicPower(80, row)).toBe(Math.round(80 + (row.rating - row.seed) / 10))
    expect(dynamicPower(100, { ...row, rating: row.seed + 500 })).toBe(100)
    expect(dynamicPower(50, undefined)).toBe(50)
  })
})
