// tests/domain/core/tiebreak.test.ts
import { describe, expect, it } from "vitest"
import type { GroupMatch, GroupStanding, Match } from "@/domain/types/tournament"
import { normalizeTiebreaker, sameTiebreaker, sortTable } from "@/domain/core/tiebreak"
import { getWinnerId, setAwayGoalsRule } from "@/domain/formats/bracket"
import { isAggregateLevel, leg2Offset } from "@/domain/simulation/knockout"

const RULES = { winPts: 3, drawPts: 1, lossPts: 0 }

function row(teamId: string, over: Partial<GroupStanding> = {}): GroupStanding {
  return { teamId, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, pts: 0, ...over }
}

function match(id: string, homeId: string, awayId: string, home: number, away: number) {
  return { id, homeId, awayId, result: { home, away } } as GroupMatch
}

const order = (s: GroupStanding[]) => s.map((r) => r.teamId)

describe("normalizeTiebreaker", () => {
  it("reads the two legacy presets as the lists they meant", () => {
    expect(normalizeTiebreaker("goal-diff")).toEqual(["gd", "gf"])
    expect(normalizeTiebreaker("head-to-head")).toEqual(["h2h", "gd", "gf"])
  })

  it("drops unknown and repeated criteria, defaulting on garbage", () => {
    expect(normalizeTiebreaker(["wins", "nope", "wins", "lots"])).toEqual(["wins", "lots"])
    expect(normalizeTiebreaker(42)).toEqual(["gd", "gf"])
    expect(normalizeTiebreaker(undefined)).toEqual(["gd", "gf"])
  })

  it("compares a legacy preset with its list as equal", () => {
    expect(sameTiebreaker("head-to-head", ["h2h", "gd", "gf"])).toBe(true)
    expect(sameTiebreaker(["gd", "gf"], ["gf", "gd"])).toBe(false)
  })
})

describe("sortTable", () => {
  it("always ranks on points first", () => {
    const s = [row("a", { pts: 1, gd: 9 }), row("b", { pts: 4, gd: -3 })]
    sortTable(s, [], ["gd"], RULES)
    expect(order(s)).toEqual(["b", "a"])
  })

  it("applies the criteria in the order given", () => {
    const s = [
      row("a", { pts: 3, gd: 2, gf: 2, won: 1 }),
      row("b", { pts: 3, gd: 0, gf: 5, won: 1 }),
    ]
    sortTable(s, [], ["gd", "gf"], RULES)
    expect(order(s)).toEqual(["a", "b"])
    sortTable(s, [], ["gf", "gd"], RULES)
    expect(order(s)).toEqual(["b", "a"])
  })

  it("ranks on wins", () => {
    const s = [row("a", { pts: 3, drawn: 3 }), row("b", { pts: 3, won: 1, lost: 2 })]
    sortTable(s, [], ["wins"], RULES)
    expect(order(s)).toEqual(["b", "a"])
  })

  it("ranks on away goals scored", () => {
    const matches = [match("m1", "a", "c", 2, 0), match("m2", "c", "b", 0, 2)]
    const s = [row("a", { pts: 3, gd: 2, gf: 2 }), row("b", { pts: 3, gd: 2, gf: 2 }), row("c")]
    sortTable(s, matches, ["gd", "gf", "awayGoals"], RULES)
    expect(order(s)).toEqual(["b", "a", "c"])
  })

  it("ranks on fair play, fewest card points first", () => {
    const matches = [
      {
        ...match("m1", "a", "c", 1, 0),
        result: { home: 1, away: 0, reds: [{ side: "home", minute: 50 }] },
      },
      match("m2", "b", "c", 1, 0),
    ] as GroupMatch[]
    const s = [row("a", { pts: 3, gd: 1, gf: 1 }), row("b", { pts: 3, gd: 1, gf: 1 }), row("c")]
    sortTable(s, matches, ["fairPlay"], RULES)
    expect(order(s)).toEqual(["b", "a", "c"])
  })

  it("draws lots the same way every time for the same fixture", () => {
    const matches = [match("seed-1", "a", "b", 1, 1)]
    const first = [row("a", { pts: 1 }), row("b", { pts: 1 }), row("c", { pts: 1 })]
    const second = [row("c", { pts: 1 }), row("b", { pts: 1 }), row("a", { pts: 1 })]
    sortTable(first, matches, ["lots"], RULES)
    sortTable(second, matches, ["lots"], RULES)
    expect(order(first)).toEqual(order(second))
  })

  it("puts head-to-head ahead of goal difference when listed first", () => {
    // a beat b; b has the better overall goal difference.
    const matches = [match("m1", "a", "b", 1, 0)]
    const s = [row("b", { pts: 6, gd: 5 }), row("a", { pts: 6, gd: 1 })]
    sortTable(s, matches, ["h2h", "gd"], RULES)
    expect(order(s)).toEqual(["a", "b"])
    sortTable(s, matches, ["gd", "h2h"], RULES)
    expect(order(s)).toEqual(["b", "a"])
  })

  it("falls back to the team id when nothing separates them", () => {
    const s = [row("b", { pts: 1 }), row("a", { pts: 1 })]
    sortTable(s, [], [], RULES)
    expect(order(s)).toEqual(["a", "b"])
  })
})

describe("away goals rule", () => {
  const tie = (leg1: [number, number], leg2: [number, number], awayGoals = true): Match => ({
    id: "m",
    homeId: "a",
    awayId: "b",
    result: { home: leg1[0], away: leg1[1] },
    // leg 2 is played at b's ground: its home side is b
    leg2Result: { home: leg2[0], away: leg2[1] },
    ...(awayGoals ? { awayGoals: true } : {}),
  })

  it("sends the side with more away goals through on a level aggregate", () => {
    // a 1-1 b, then b 2-2 a: 3-3 on aggregate, a scored 2 away, b scored 1.
    expect(getWinnerId(tie([1, 1], [2, 2]))).toBe("a")
    // a 2-2 b, then b 1-1 a: b scored 2 away.
    expect(getWinnerId(tie([2, 2], [1, 1]))).toBe("b")
  })

  it("leaves the tie open without the rule", () => {
    expect(getWinnerId(tie([1, 1], [2, 2], false))).toBeNull()
  })

  it("lets kicks decide when the away goals are level too", () => {
    const m = tie([1, 0], [1, 0])
    expect(getWinnerId(m)).toBeNull()
    m.leg2Result = { home: 1, away: 0, penHome: 5, penAway: 4 }
    expect(getWinnerId(m)).toBe("b")
  })

  it("only counts as level on aggregate when away goals are level as well", () => {
    const m: Match = {
      id: "m",
      homeId: "a",
      awayId: "b",
      result: { home: 1, away: 1 },
      awayGoals: true,
    }
    const offset = leg2Offset(m)
    expect(isAggregateLevel(2, 2, offset)).toBe(false)
    expect(isAggregateLevel(1, 1, offset)).toBe(true)
    expect(isAggregateLevel(2, 2, leg2Offset({ ...m, awayGoals: undefined }))).toBe(true)
  })

  it("is switched only on ties still to be decided", () => {
    const open: Match = { id: "o", homeId: "a", awayId: "b", result: null, leg2Result: null }
    const done = tie([1, 1], [2, 2], false)
    const single: Match = { id: "s", homeId: "a", awayId: "b", result: null }
    setAwayGoalsRule([open, done, single, undefined], true)
    expect(open.awayGoals).toBe(true)
    expect(done.awayGoals).toBeUndefined()
    expect(single.awayGoals).toBeUndefined()
  })
})
