// tests/domain/season/schedule.test.ts
//
// The fixture calendar: dates derived from the schedule per matchday, venues
// handed out in turn, hand-set values winning, and storage input cleaned.
import { describe, expect, it } from "vitest"
import { createTournament } from "@/domain/formats/tournament"
import {
  addDays,
  buildCalendar,
  calendarByMatch,
  calendarDays,
  isIsoDate,
  normalizeSchedule,
} from "@/domain/season/schedule"
import { makeTeams } from "@tests/domain/helpers"
import type { PhaseEdge, TournamentPhase } from "@/domain/types/tournament"

describe("addDays / isIsoDate", () => {
  it("moves across month and year ends", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02")
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28")
  })
  it("accepts only yyyy-mm-dd", () => {
    expect(isIsoDate("2026-06-11")).toBe(true)
    expect(isIsoDate("11/06/2026")).toBe(false)
    expect(isIsoDate(42)).toBe(false)
  })
})

describe("buildCalendar", () => {
  it("is empty of dates without a schedule", () => {
    const t = createTournament("cup", makeTeams(8))
    expect(buildCalendar(t).every((e) => !e.date && !e.venue)).toBe(true)
    expect(calendarByMatch(t).size).toBe(0)
  })

  it("dates each round one gap later and cycles venues", () => {
    const t = createTournament("cup", makeTeams(8))
    t.schedule = { startDate: "2026-06-11", daysBetween: 4, venues: ["A", "B", "C"] }
    const cal = buildCalendar(t)
    const qf = cal.filter((e) => e.stage === t.rounds[0].name)
    expect(qf).toHaveLength(4)
    expect(qf.every((e) => e.date === "2026-06-11")).toBe(true)
    expect(qf.map((e) => e.venue)).toEqual(["A", "B", "C", "A"])
    const final = cal.find((e) => e.stage === t.rounds[t.rounds.length - 1].name)
    expect(final?.date).toBe("2026-06-19")
  })

  it("puts group matchdays before the knockout", () => {
    const t = createTournament("wc", makeTeams(8), 1, false, undefined, 2)
    t.schedule = { startDate: "2026-06-01", daysBetween: 1 }
    const cal = buildCalendar(t)
    const groupDates = new Set(cal.filter((e) => e.stage.includes("Group")).map((e) => e.date))
    // Two groups of four: three matchdays.
    expect([...groupDates].sort()).toEqual(["2026-06-01", "2026-06-02", "2026-06-03"])
    const firstKo = cal.find((e) => e.stage === t.rounds[0].name)
    expect(firstKo?.date).toBe("2026-06-04")
  })

  it("lets a hand-set date and venue win", () => {
    const t = createTournament("cup", makeTeams(4))
    t.schedule = { startDate: "2026-06-11", daysBetween: 3, venues: ["A"] }
    t.rounds[0].matches[0].date = "2026-07-01"
    t.rounds[0].matches[0].venue = "Home"
    const entry = calendarByMatch(t).get(t.rounds[0].matches[0].id)
    expect(entry?.date).toBe("2026-07-01")
    expect(entry?.venue).toBe("Home")
  })

  it("dates custom phases by the graph, parallel phases together", () => {
    const t = createTournament("cup", makeTeams(4))
    const phase = (id: string) =>
      ({
        id,
        rounds: [{ name: id, matches: [{ id: `m${id}`, homeId: "a", awayId: "b", result: null }] }],
      }) as unknown as TournamentPhase
    t.rounds = []
    t.phases = [phase("C"), phase("A"), phase("B")]
    t.phaseEdges = [
      { id: "e1", fromPhaseId: "A", toPhaseId: "C", fromRank: 1, toRank: 2 },
      { id: "e2", fromPhaseId: "A", toPhaseId: "B", fromRank: 3, toRank: 4 },
    ] as PhaseEdge[]
    t.schedule = { startDate: "2026-06-11", daysBetween: 7 }
    const dates = Object.fromEntries(buildCalendar(t).map((e) => [e.stage, e.date]))
    expect(dates).toEqual({ A: "2026-06-11", B: "2026-06-18", C: "2026-06-18" })
  })

  it("adds a second-leg entry one gap after the first", () => {
    const t = createTournament("cup", makeTeams(4))
    t.rounds[0].matches[0].leg2Result = null
    t.schedule = { startDate: "2026-06-11", daysBetween: 7 }
    const legs = buildCalendar(t).filter((e) => e.match.id === t.rounds[0].matches[0].id)
    expect(legs.map((e) => [e.leg, e.date])).toEqual([
      [1, "2026-06-11"],
      [2, "2026-06-18"],
    ])
    expect(legs[1].homeId).toBe(t.rounds[0].matches[0].awayId)
  })
})

describe("calendarDays", () => {
  it("groups by date in order and skips undated legs and ties waiting on a side", () => {
    const t = createTournament("cup", makeTeams(4))
    t.schedule = { startDate: "2026-06-11", daysBetween: 2 }
    const final = t.rounds[1].matches[0]
    expect(calendarDays(buildCalendar(t)).map((d) => d.date)).toEqual(["2026-06-11"])
    final.homeId = t.teamIds[0]
    final.awayId = t.teamIds[1]
    const days = calendarDays(buildCalendar(t))
    expect(days.map((d) => d.date)).toEqual(["2026-06-11", "2026-06-13"])
    expect(calendarDays([{ ...buildCalendar(t)[0], date: undefined }])).toEqual([])
  })
})

describe("normalizeSchedule", () => {
  it("drops an unusable start date", () => {
    expect(normalizeSchedule({ startDate: "soon", daysBetween: 3 })).toBeUndefined()
    expect(normalizeSchedule(null)).toBeUndefined()
  })
  it("clamps the gap and cleans venues", () => {
    expect(
      normalizeSchedule({ startDate: "2026-06-11", daysBetween: 500, venues: [" A ", "", 3] })
    ).toEqual({ startDate: "2026-06-11", daysBetween: 60, venues: ["A"] })
  })
})
