// tests/domain/season/predictions.test.ts
//
// The predictions game: which picks a format offers, how they score as
// results arrive, and the share code that carries them between friends.
import { describe, expect, it } from "vitest"
import { createTournament } from "@/domain/formats/tournament"
import { simulateKnockoutAll } from "@/domain/formats/knockoutOps"
import { getWinnerId } from "@/domain/formats/bracket"
import {
  decodePicks,
  encodePicks,
  hasPicks,
  normalizePicks,
  predictionShape,
  PREDICTION_POINTS,
  reachCount,
  reachedRound,
  scorePredictions,
} from "@/domain/season/predictions"
import { makeTeams } from "@tests/domain/helpers"

describe("predictionShape", () => {
  it("offers semis and final for an 8-team bracket, not the first round", () => {
    const t = createTournament("cup", makeTeams(8))
    expect(predictionShape(t)).toEqual({
      tables: [],
      reach: [1, 0],
      bracketSize: 8,
      champion: true,
    })
  })

  it("offers each group's order and the knockout for groups + bracket", () => {
    const t = createTournament("wc", makeTeams(16), { groupCount: 4 })
    const shape = predictionShape(t)!
    expect(shape.tables).toHaveLength(4)
    expect(shape.tables[0].qualify).toBe(2)
    expect(shape.reach).toEqual([2, 1, 0])
  })

  it("scores a first round with byes and caps its picks at the real field", () => {
    const t = createTournament("wc", makeTeams(12), { groupCount: 3 })
    const shape = predictionShape(t)!
    expect(shape.reach).toEqual([2, 1, 0])
    expect(reachCount(shape, 2)).toBe(6)
    // Six qualifiers in an eight-slot round: two of them have a bye.
    const ids = ["t1", "t2", "t3", "t4", "t5", "t6"]
    const slots = [
      ["t1", null],
      ["t2", "t3"],
      ["t4", null],
      ["t5", "t6"],
    ]
    t.rounds[0].matches.forEach((m, i) => {
      m.homeId = slots[i][0]
      m.awayId = slots[i][1]
    })
    const score = scorePredictions(t, { reach: { 2: ids } })
    expect(score.reach).toBe(6 * PREDICTION_POINTS.reach[2])
    expect(score.max).toBe(score.reach)
  })

  it("has nothing for a double-elimination bracket", () => {
    const t = createTournament("cup", makeTeams(8))
    t.doubleElim = true
    expect(predictionShape(t)).toBeNull()
  })
})

describe("scorePredictions", () => {
  it("counts every pick toward the ceiling before anything is decided", () => {
    const t = createTournament("cup", makeTeams(8))
    const ids = t.teamIds
    const s = scorePredictions(t, { champion: ids[0], reach: { 0: [ids[0], ids[1]] } })
    expect(s.total).toBe(0)
    expect(s.started).toBe(false)
    expect(s.max).toBe(PREDICTION_POINTS.champion + 2 * PREDICTION_POINTS.reach[0])
  })

  it("scores the champion and the finalists once the bracket is played", () => {
    const teams = makeTeams(8)
    const t = createTournament("cup", teams)
    simulateKnockoutAll(t, teams)
    const final = t.rounds[t.rounds.length - 1].matches[0]
    t.winnerId = getWinnerId(final)
    const loser = final.homeId === t.winnerId ? final.awayId! : final.homeId!
    const s = scorePredictions(t, { champion: t.winnerId!, reach: { 0: [t.winnerId!, loser] } })
    expect(s.started).toBe(true)
    expect(s.champion).toBe(PREDICTION_POINTS.champion)
    expect(s.reach).toBe(2 * PREDICTION_POINTS.reach[0])
    expect(s.total).toBe(s.max)
  })

  it("knows who reached a round only once every side of it is filled", () => {
    const t = createTournament("cup", makeTeams(8))
    expect(reachedRound(t, 0)).toBeNull()
    simulateKnockoutAll(t, makeTeams(8))
    const final = t.rounds.at(-1)!.matches[0]
    expect(reachedRound(t, 0)).toEqual(new Set([final.homeId, final.awayId]))
  })

  it("scores a finished group by exact place and qualification", () => {
    const t = createTournament("wc", makeTeams(8), { groupCount: 2 })
    const g = t.groups![0]
    g.matches.forEach((m) => (m.result = { home: 1, away: 0 }))
    g.standings = g.teamIds.map((teamId) => ({
      teamId,
      played: 3,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      pts: 0,
    }))
    const [a, b, c, d] = g.teamIds
    // a and b exact (2 + 1 each); d called 3rd but finished 4th; c called 4th, finished 3rd.
    const s = scorePredictions(t, { tables: { 0: [a, b, d, c] } })
    expect(s.tables).toBe(2 * (PREDICTION_POINTS.exactPlace + PREDICTION_POINTS.qualified))
  })
})

describe("share code", () => {
  it("round-trips picks within the same tournament", () => {
    const t = createTournament("cup", makeTeams(8))
    const ids = t.teamIds
    const picks = {
      champion: ids[3],
      reach: { 0: [ids[3], ids[5]], 1: [ids[3], ids[5], ids[0], ids[7]] },
    }
    const teams = makeTeams(8)
    expect(decodePicks(t, encodePicks(t, picks, teams), teams)).toEqual(picks)
  })

  it("reads a code made on another device, where the same teams have other ids", () => {
    const mine = makeTeams(8)
    const theirs = mine.map((tm) => ({ ...tm, id: `x${tm.id}` })).reverse()
    const a = createTournament("cup", mine)
    const b = createTournament("cup", theirs)
    const code = encodePicks(a, { champion: "t3" }, mine)
    expect(decodePicks(b, code, theirs)).toEqual({ champion: "xt3" })
  })

  it("refuses a code from another tournament or a broken one", () => {
    const a = createTournament("a", makeTeams(8))
    const b = createTournament("b", makeTeams(6))
    const teams = makeTeams(8)
    const code = encodePicks(a, { champion: a.teamIds[0] }, teams)
    expect(decodePicks(b, code, teams)).toBeNull()
    expect(decodePicks(a, "nonsense", teams)).toBeNull()
    expect(decodePicks(a, code.slice(0, -3) + "!!!", teams)).toBeNull()
  })
})

describe("normalizePicks / hasPicks", () => {
  it("drops unknown teams and duplicates", () => {
    const picks = normalizePicks(
      { champion: "ghost", tables: { 0: ["t1", "t1", "x"] }, reach: { 0: [] } },
      ["t1", "t2"]
    )
    expect(picks).toEqual({ tables: { 0: ["t1"] } })
    expect(hasPicks(picks)).toBe(true)
    expect(hasPicks({})).toBe(false)
  })
})
