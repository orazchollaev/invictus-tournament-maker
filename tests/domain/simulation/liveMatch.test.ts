// tests/domain/simulation/liveMatch.test.ts
import { afterEach, describe, expect, it } from "vitest"
import type { Player } from "@/domain/types/player"
import type { Coach, Team } from "@/domain/types/team"
import type { ManagerLineupSlot } from "@/domain/types/tournament"
import {
  MAX_SUBSTITUTIONS,
  applySubstitution,
  benchFor,
  liveFatigueByPlayer,
  onPitchFor,
  resolveInjury,
} from "@/domain/simulation/liveSubs"
import { liveTeamStats } from "@/domain/simulation/liveStats"
import { generateTeamStats } from "@/domain/events/teamStats"
import {
  advanceMinute,
  createLiveMatch,
  decideAiTactics,
  endMinute,
  finishLiveMatch,
  playToEnd,
  setTactics,
} from "@/domain/simulation/liveMatch"
import { type LiveMatchState } from "@/domain/simulation/liveState"
import { setSimConfig } from "@/domain/simulation/simulation"
import { makeRng } from "@/domain/core/utils"
import { claimWatchedMatch, pendingKey, stashWatchedMatch } from "@/domain/events/pending"
import { FULL_TIME_MINUTES, REGULATION_MINUTES } from "@/domain/core/periods"
import { LINEUP_SIZE, slotPower } from "@/domain/events/lineup"

const DEFAULT_CONFIG = {
  surpriseFactor: 50,
  formFactor: false,
  homeAdvantage: 6,
  redCardImpact: true,
  injuriesEnabled: true,
}

afterEach(() => {
  setSimConfig(DEFAULT_CONFIG)
})

const POSITION_CYCLE = [
  "GK",
  "DEF",
  "DEF",
  "DEF",
  "DEF",
  "MID",
  "MID",
  "MID",
  "MID",
  "FWD",
  "FWD",
  "GK",
  "DEF",
  "MID",
  "FWD",
  "DEF",
  "MID",
  "FWD",
] as const

function squad(teamId: string, size = 18, power = 60): Player[] {
  return Array.from({ length: size }, (_, i) => ({
    id: `${teamId}-p${i}`,
    teamId,
    name: `${teamId} player ${i}`,
    position: POSITION_CYCLE[i % POSITION_CYCLE.length],
    power,
  }))
}

function team(id: string, power = 60, coach?: Coach): Team {
  return { id, name: id, color: "#333333", power, ...(coach ? { coach } : {}) }
}

function kickoff(
  overrides: Partial<Parameters<typeof createLiveMatch>[0]> = {},
  rng?: () => number
): LiveMatchState {
  return createLiveMatch(
    {
      homeTeam: team("h"),
      awayTeam: team("a"),
      homeSquad: squad("h"),
      awaySquad: squad("a"),
      ...overrides,
    },
    rng
  )
}

/** Goals on the timeline, per side — the invariant the scoreboard must match. */
function goalsFromEvents(state: LiveMatchState): { home: number; away: number } {
  const scoring = new Set(["goal", "penGoal", "ownGoal"])
  const tally = { home: 0, away: 0 }
  for (const event of state.events) {
    if (scoring.has(event.type)) tally[event.side]++
  }
  return tally
}

describe("createLiveMatch", () => {
  it("fields eleven a side and puts the rest on the bench", () => {
    const state = kickoff()
    expect(onPitchFor(state, "home")).toHaveLength(LINEUP_SIZE)
    expect(onPitchFor(state, "away")).toHaveLength(LINEUP_SIZE)
    expect(benchFor(state, "home")).toHaveLength(18 - LINEUP_SIZE)
  })

  it("starts at 0-0, on minute zero, with nothing decided", () => {
    const state = kickoff()
    expect(state.minute).toBe(0)
    expect(state.score).toEqual({ home: 0, away: 0 })
    expect(state.events).toHaveLength(0)
    expect(state.finished).toBe(false)
    expect(state.ft).toBeUndefined()
  })

  it("lines the managed side up in the user's shape, not the club coach's", () => {
    const state = kickoff({
      homeTeam: team("h", 60, { name: "C", formation: "5-4-1", style: "defensive", power: 50 }),
      managedSide: "home",
      managedTactics: { formation: "3-4-3", style: "attacking" },
    })
    expect(state.home.tactics).toEqual({ formation: "3-4-3", style: "attacking" })
    expect(onPitchFor(state, "home").filter((s) => s.position === "FWD")).toHaveLength(3)
  })

  it("leaves an unmanaged side on its coach's instructions", () => {
    const state = kickoff({
      awayTeam: team("a", 60, { name: "C", formation: "5-3-2", style: "defensive", power: 40 }),
    })
    expect(state.away.tactics).toEqual({ formation: "5-3-2", style: "defensive" })
    expect(state.away.managed).toBe(false)
  })

  it("plays a coachless side straight down the middle", () => {
    const state = kickoff()
    expect(state.home.tactics.style).toBe("balanced")
    expect(state.home.coachPower).toBeUndefined()
  })

  /**
   * Regression: `buildLineup` used to fill any slot the manager left short
   * of the formation's count for that position by drawing, power-weighted,
   * from the *whole* squad at that position — so a bench player with more
   * power than the manager's actual pick (a backup keeper started over the
   * first choice, a striker benched in favor of a weaker one) kept winning
   * that draw back onto the pitch regardless of what was picked. See
   * `domain/events/lineup.ts`'s `managed` parameter.
   */
  describe("a managed side only ever fields who was actually picked", () => {
    function keeperAndStrikerSquad(): Player[] {
      return [
        { id: "gk-star", teamId: "h", name: "GK Star", position: "GK", power: 95 },
        { id: "gk-pick", teamId: "h", name: "GK Pick", position: "GK", power: 30 },
        ...Array.from({ length: 6 }, (_, i) => ({
          id: `def-${i}`,
          teamId: "h",
          name: `D${i}`,
          position: "DEF" as const,
          power: 60 + i,
        })),
        ...Array.from({ length: 6 }, (_, i) => ({
          id: `mid-${i}`,
          teamId: "h",
          name: `M${i}`,
          position: "MID" as const,
          power: 60 + i,
        })),
        { id: "fwd-star", teamId: "h", name: "FWD Star", position: "FWD", power: 95 },
        { id: "fwd-pick", teamId: "h", name: "FWD Pick", position: "FWD", power: 30 },
      ]
    }

    const managedStartingXI: ManagerLineupSlot[] = [
      { position: "GK", playerId: "gk-pick" },
      { position: "DEF", playerId: "def-0" },
      { position: "DEF", playerId: "def-1" },
      { position: "DEF", playerId: "def-2" },
      { position: "DEF", playerId: "def-3" },
      { position: "MID", playerId: "mid-0" },
      { position: "MID", playerId: "mid-1" },
      { position: "MID", playerId: "mid-2" },
      { position: "MID", playerId: "mid-3" },
      { position: "FWD", playerId: "fwd-pick" },
      { position: "FWD", playerId: null },
    ]
    const managedStartingIds = managedStartingXI
      .map((s) => s.playerId)
      .filter((id): id is string => id !== null)

    it("fields the picked backup keeper and striker, not the stronger benched ones", () => {
      const state = kickoff({
        managedSide: "home",
        homeSquad: keeperAndStrikerSquad(),
        managedTactics: { formation: "4-4-2", style: "balanced" },
        managedStartingXI,
      })
      const ids = onPitchFor(state, "home").map((s) => s.playerId)
      expect(ids).toContain("gk-pick")
      expect(ids).toContain("fwd-pick")
      expect(ids).not.toContain("gk-star")
      expect(ids).not.toContain("fwd-star")
    })

    /**
     * The same invariant, but through a whole match at high speed with a
     * red card and one manual substitution mid-way through — the scenario
     * that surfaced the bug in practice — over many random matches.
     */
    it("never resurrects a benched player through a red card and a substitution", () => {
      const homeSquad = keeperAndStrikerSquad()
      let redCardMatches = 0
      for (let seed = 0; seed < 60 && redCardMatches < 15; seed++) {
        const state = kickoff({
          managedSide: "home",
          homeSquad,
          managedTactics: { formation: "4-4-2", style: "balanced" },
          managedStartingXI,
        })

        let subbed = false
        let sawRedOnHome = false
        let guard = 0
        while (!state.finished && guard++ < 130) {
          const fresh = advanceMinute(state)
          if (fresh.some((e) => e.type === "red" && e.side === "home")) sawRedOnHome = true

          const ids = onPitchFor(state, "home")
            .map((s) => s.playerId)
            .filter((id): id is string => id !== null)
          const subbedInIds = state.home.state.subs.map((sub) => sub.inSlot.playerId)
          const allowed = new Set([...managedStartingIds, ...subbedInIds])
          for (const id of ids) expect(allowed.has(id)).toBe(true)

          if (sawRedOnHome && !subbed) {
            const outSlot = onPitchFor(state, "home")[0]
            const inPlayer = benchFor(state, "home")[0]
            if (outSlot && inPlayer) {
              applySubstitution(state, "home", outSlot, inPlayer)
              subbed = true
            }
          }
        }
        if (sawRedOnHome) redCardMatches++
      }
      // The scenario itself (a red card actually happening) has to occur
      // often enough across the seeds for this test to mean anything.
      expect(redCardMatches).toBeGreaterThan(0)
    })
  })
})

describe("advanceMinute", () => {
  it("runs to the final whistle at ninety", () => {
    const state = kickoff()
    playToEnd(state)
    expect(state.minute).toBe(REGULATION_MINUTES)
    expect(state.finished).toBe(true)
    expect(endMinute(state)).toBe(REGULATION_MINUTES)
  })

  it("does nothing once the whistle has gone", () => {
    const state = kickoff()
    playToEnd(state)
    expect(advanceMinute(state)).toEqual([])
    expect(state.minute).toBe(REGULATION_MINUTES)
  })

  it("the scoreboard always equals the goals on the timeline", () => {
    for (let i = 0; i < 50; i++) {
      const state = kickoff()
      playToEnd(state)
      expect(goalsFromEvents(state)).toEqual(state.score)
    }
  })

  it("never places an event outside the minutes actually played", () => {
    for (let i = 0; i < 20; i++) {
      const state = kickoff()
      playToEnd(state)
      for (const event of state.events) {
        expect(event.minute).toBeGreaterThanOrEqual(1)
        expect(event.minute).toBeLessThanOrEqual(endMinute(state))
      }
    }
  })

  it("produces plausible scorelines over many matches", () => {
    let goals = 0
    const runs = 200
    for (let i = 0; i < runs; i++) {
      const state = kickoff()
      playToEnd(state)
      goals += state.score.home + state.score.away
      expect(state.score.home).toBeLessThan(12)
      expect(state.score.away).toBeLessThan(12)
    }
    // Two even sides, ~1.45 expected goals each before home advantage. Wide
    // bounds so only a genuinely broken rate can fail this.
    const perMatch = goals / runs
    expect(perMatch).toBeGreaterThan(1.5)
    expect(perMatch).toBeLessThan(5.5)
  })

  it("a stronger side wins far more often than it loses", () => {
    setSimConfig({ surpriseFactor: 20, homeAdvantage: 0 })
    let strongWins = 0
    let weakWins = 0
    for (let i = 0; i < 200; i++) {
      const state = kickoff({
        homeTeam: team("h", 95),
        awayTeam: team("a", 35),
        homeSquad: squad("h", 18, 95),
        awaySquad: squad("a", 18, 35),
      })
      playToEnd(state)
      if (state.score.home > state.score.away) strongWins++
      else if (state.score.away > state.score.home) weakWins++
    }
    expect(strongWins).toBeGreaterThan(weakWins * 3)
  })

  it("only ever credits a goal to somebody still on the pitch", () => {
    for (let i = 0; i < 40; i++) {
      const state = kickoff()
      playToEnd(state)
      const sentOff = new Map<string, number>()
      for (const event of state.events) {
        if (event.type === "red" && event.playerId) sentOff.set(event.playerId, event.minute)
      }
      for (const event of state.events) {
        if (event.type !== "goal" && event.type !== "penGoal") continue
        if (!event.playerId) continue
        const off = sentOff.get(event.playerId)
        if (off !== undefined) expect(event.minute).toBeLessThan(off)
      }
    }
  })
})

describe("tactics during a match", () => {
  it("switching to attacking raises the scoring rate over the rest of the match", () => {
    setSimConfig({
      surpriseFactor: 50,
      homeAdvantage: 0,
      redCardImpact: false,
      injuriesEnabled: false,
    })

    // Seeded so the comparison is identical every run: two unseeded samples of
    // 400 halves each overlapped now and then and failed the bound by chance.
    function secondHalfGoals(style: "attacking" | "defensive"): number {
      const rng = makeRng(2026)
      let goals = 0
      for (let i = 0; i < 400; i++) {
        const state = kickoff(
          { managedSide: "home", managedTactics: { formation: "4-4-2", style: "balanced" } },
          rng
        )
        while (state.minute < 45) advanceMinute(state, rng)
        const atHalfTime = state.score.home
        setTactics(state, "home", { formation: style === "attacking" ? "3-4-3" : "5-4-1", style })
        playToEnd(state, rng)
        goals += state.score.home - atHalfTime
      }
      return goals
    }

    const attacking = secondHalfGoals("attacking")
    const defensive = secondHalfGoals("defensive")
    // ~+21% vs ~-16% on the rate across 400 second halves each — measured at
    // roughly 366 goals against 235. The bound is set far below that gap so
    // only a real regression, not ordinary noise, can fail it.
    expect(attacking).toBeGreaterThan(defensive * 1.15)
  })

  it("the AI throws players forward when it is losing late", () => {
    const state = kickoff({ managedSide: "home" })
    state.minute = 80
    state.score = { home: 2, away: 0 }
    decideAiTactics(state, "away")
    expect(state.away.tactics.style).toBe("attacking")
  })

  it("the AI leaves the managed side's instructions alone", () => {
    const state = kickoff({
      managedSide: "home",
      managedTactics: { formation: "5-4-1", style: "defensive" },
    })
    state.minute = 85
    state.score = { home: 0, away: 3 }
    decideAiTactics(state, "home")
    expect(state.home.tactics.style).toBe("defensive")
  })
})

describe("substitutions", () => {
  it("puts the replacement on the pitch and takes the other man off", () => {
    const state = kickoff({ managedSide: "home" })
    advanceMinute(state)

    const outSlot = onPitchFor(state, "home")[5]
    const inPlayer = benchFor(state, "home")[0]
    expect(applySubstitution(state, "home", outSlot, inPlayer)).not.toBeNull()

    const pitch = onPitchFor(state, "home")
    expect(pitch).toHaveLength(LINEUP_SIZE)
    expect(pitch).not.toContain(outSlot)
    expect(pitch.some((slot) => slot.playerId === inPlayer.id)).toBe(true)
    expect(benchFor(state, "home")).not.toContain(inPlayer)
  })

  it("records it on the timeline, both men named", () => {
    const state = kickoff({ managedSide: "home" })
    advanceMinute(state)
    const outSlot = onPitchFor(state, "home")[3]
    const inPlayer = benchFor(state, "home")[0]
    applySubstitution(state, "home", outSlot, inPlayer)

    const sub = state.events.find((e) => e.type === "sub")
    expect(sub).toMatchObject({ side: "home", playerId: inPlayer.id, assistId: outSlot.playerId })
  })

  it("refuses a man who is not on the pitch and one who is not on the bench", () => {
    const state = kickoff({ managedSide: "home" })
    advanceMinute(state)
    const awaySlot = onPitchFor(state, "away")[0]
    const homeBench = benchFor(state, "home")[0]
    expect(applySubstitution(state, "home", awaySlot, homeBench)).toBeNull()

    const homeSlot = onPitchFor(state, "home")[0]
    const alreadyPlaying = state.home.squad.find(
      (p) => p.id === onPitchFor(state, "home")[1].playerId
    )!
    expect(applySubstitution(state, "home", homeSlot, alreadyPlaying)).toBeNull()
  })

  it("still fields eleven when a substitute is himself substituted", () => {
    const state = kickoff({ managedSide: "home", homeSquad: squad("h", 20) })
    advanceMinute(state)

    const first = benchFor(state, "home")[0]
    applySubstitution(state, "home", onPitchFor(state, "home")[4], first)
    const firstSlot = onPitchFor(state, "home").find((s) => s.playerId === first.id)!

    advanceMinute(state)
    const second = benchFor(state, "home")[0]
    expect(applySubstitution(state, "home", firstSlot, second)).not.toBeNull()

    const pitch = onPitchFor(state, "home")
    expect(pitch).toHaveLength(LINEUP_SIZE)
    expect(pitch.some((s) => s.playerId === first.id)).toBe(false)
    expect(pitch.some((s) => s.playerId === second.id)).toBe(true)

    // And the three men who wore that shirt split the ninety between them.
    playToEnd(state)
    const { stats } = finishLiveMatch(state)
    const shirt = stats.lines.filter((l) =>
      [first.id, second.id, firstSlot.playerId].includes(l.playerId)
    )
    const minutes = shirt.reduce((sum, l) => sum + (l.minutesPlayed ?? 0), 0)
    expect(minutes).toBeGreaterThan(0)
    expect(minutes).toBeLessThanOrEqual(REGULATION_MINUTES)
  })

  it("stops at the allowance", () => {
    const state = kickoff({ managedSide: "home", homeSquad: squad("h", 20) })
    advanceMinute(state)
    for (let i = 0; i < MAX_SUBSTITUTIONS; i++) {
      const outSlot = onPitchFor(state, "home")[i]
      const inPlayer = benchFor(state, "home")[0]
      expect(applySubstitution(state, "home", outSlot, inPlayer)).not.toBeNull()
    }
    const extra = applySubstitution(
      state,
      "home",
      onPitchFor(state, "home")[LINEUP_SIZE - 1],
      benchFor(state, "home")[0]
    )
    expect(extra).toBeNull()
    expect(state.home.subsUsed).toBe(MAX_SUBSTITUTIONS)
  })

  it("the man coming on is worth what he is worth in that shirt", () => {
    const state = kickoff({ managedSide: "home" })
    advanceMinute(state)

    const outSlot = onPitchFor(state, "home")[2]
    const inPlayer = benchFor(state, "home")[0]
    const before = onPitchFor(state, "home").reduce((sum, s) => sum + s.power, 0)
    applySubstitution(state, "home", outSlot, inPlayer)

    const inSlot = onPitchFor(state, "home").find((s) => s.playerId === inPlayer.id)!
    expect(inSlot.position).toBe(outSlot.position)
    expect(inSlot.power).toBe(slotPower(inPlayer, outSlot.position))

    const after = onPitchFor(state, "home").reduce((sum, s) => sum + s.power, 0)
    expect(after - before).toBe(inSlot.power - outSlot.power)
  })
})

describe("red cards", () => {
  it("leave the side a man short for the rest of the match", () => {
    let checked = 0
    for (let i = 0; i < 120 && checked < 5; i++) {
      const state = kickoff()
      playToEnd(state)
      const red = state.events.find((e) => e.type === "red")
      if (!red) continue
      checked++
      const shorthanded = state[red.side]
      const pitch = onPitchFor(state, red.side)
      expect(pitch.length).toBeLessThan(LINEUP_SIZE)
      expect(shorthanded.state.dismissals.length).toBeGreaterThan(0)
      expect(state.reds.some((r) => r.side === red.side && r.minute === red.minute)).toBe(true)
    }
    expect(checked).toBeGreaterThan(0)
  })

  it("are never rolled in the opening quarter-hour, unless it's a second yellow", () => {
    for (let i = 0; i < 60; i++) {
      const state = kickoff()
      playToEnd(state)
      for (const red of state.events.filter((e) => e.type === "red")) {
        if (red.minute >= 15) continue
        const priorYellows = state.events.filter(
          (e) => e.type === "yellow" && e.side === red.side && e.playerId === red.playerId
        )
        expect(priorYellows.length).toBeGreaterThanOrEqual(2)
      }
    }
  })

  it("sends a player off for a second yellow, at any minute", () => {
    let checked = 0
    for (let i = 0; i < 400 && checked < 3; i++) {
      const state = kickoff()
      playToEnd(state)
      for (const side of ["home", "away"] as const) {
        const bookings = new Map<string, number>()
        for (const event of state.events) {
          if (event.type !== "yellow" || event.side !== side || !event.playerId) continue
          bookings.set(event.playerId, (bookings.get(event.playerId) ?? 0) + 1)
        }
        for (const [playerId, count] of bookings) {
          if (count < 2) continue
          checked++
          expect(
            state.events.some((e) => e.type === "red" && e.side === side && e.playerId === playerId)
          ).toBe(true)
        }
      }
    }
  })
})

describe("a tie that needs a winner", () => {
  function playTie(): LiveMatchState {
    const state = kickoff({ requiresWinner: true })
    playToEnd(state)
    return state
  }

  it("runs to a hundred and twenty when level at ninety, and stamps the 90' score", () => {
    let sawExtraTime = 0
    for (let i = 0; i < 60 && sawExtraTime < 3; i++) {
      const state = playTie()
      if (!state.extraTime) {
        expect(state.minute).toBe(REGULATION_MINUTES)
        expect(state.score.home).not.toBe(state.score.away)
        continue
      }
      sawExtraTime++
      expect(state.minute).toBe(FULL_TIME_MINUTES)
      expect(state.ft).toBeDefined()
      expect(state.ft!.home).toBe(state.ft!.away)
      expect(state.score.home).toBeGreaterThanOrEqual(state.ft!.home)
      expect(state.score.away).toBeGreaterThanOrEqual(state.ft!.away)
    }
    expect(sawExtraTime).toBeGreaterThan(0)
  })

  it("goes to kicks only when still level after extra time", () => {
    let sawShootout = 0
    for (let i = 0; i < 200 && sawShootout < 3; i++) {
      const state = playTie()
      if (!state.shootout) {
        if (state.extraTime) expect(state.score.home).not.toBe(state.score.away)
        continue
      }
      sawShootout++
      expect(state.score.home).toBe(state.score.away)
      expect(state.shootout.penHome).not.toBe(state.shootout.penAway)
    }
    expect(sawShootout).toBeGreaterThan(0)
  })

  it("counts the first leg when deciding whether the tie is level", () => {
    // Home lost the first leg 0-2, so 2-0 here is level on aggregate and the
    // tie has to go on. The ninetieth minute can still produce a goal, so the
    // assertion is the rule itself rather than a fixed outcome.
    const offset = { home: 0, away: 2 }
    for (let i = 0; i < 30; i++) {
      const state = kickoff({ requiresWinner: true, aggregateOffset: offset })
      while (state.minute < REGULATION_MINUTES - 1) advanceMinute(state)
      state.score = { home: 2, away: 0 }
      advanceMinute(state)

      const level = state.score.home + offset.home === state.score.away + offset.away
      expect(state.extraTime).toBe(level)
      expect(state.finished).toBe(!level)
    }
  })

  it("ends at ninety when a league match is drawn", () => {
    const state = kickoff({ requiresWinner: false })
    playToEnd(state)
    expect(state.extraTime).toBe(false)
    expect(state.shootout).toBeUndefined()
    expect(state.minute).toBe(REGULATION_MINUTES)
  })
})

describe("finishLiveMatch", () => {
  it("hands back a result matching the match that was played", () => {
    const state = kickoff()
    playToEnd(state)
    const { result } = finishLiveMatch(state)
    expect(result.home).toBe(state.score.home)
    expect(result.away).toBe(state.score.away)
    expect(result.ft).toBeUndefined()
  })

  it("builds a report whose goals add up to the score", () => {
    for (let i = 0; i < 30; i++) {
      const state = kickoff()
      playToEnd(state)
      const { stats } = finishLiveMatch(state)

      const scored = { home: 0, away: 0 }
      for (const line of stats.lines) scored[line.side] += line.goals
      // Own goals count for the other side, so they are added back the same
      // way the report renders them.
      const ownGoals = { home: 0, away: 0 }
      for (const event of state.events) {
        if (event.type === "ownGoal") ownGoals[event.side]++
      }
      expect(scored.home + ownGoals.home).toBe(state.score.home)
      expect(scored.away + ownGoals.away).toBe(state.score.away)
    }
  })

  it("rates every player in range and gives both sides a full set of lines", () => {
    const state = kickoff()
    playToEnd(state)
    const { stats } = finishLiveMatch(state)
    expect(stats.lines.filter((l) => l.side === "home").length).toBeGreaterThanOrEqual(LINEUP_SIZE)
    for (const line of stats.lines) {
      expect(line.rating).toBeGreaterThanOrEqual(1)
      expect(line.rating).toBeLessThanOrEqual(10)
    }
  })

  it("returns the timeline in minute order", () => {
    const state = kickoff()
    playToEnd(state)
    const { stats } = finishLiveMatch(state)
    const minutes = stats.events.map((e) => e.minute)
    expect([...minutes].sort((a, b) => a - b)).toEqual(minutes)
  })

  it("carries the substitutions through to the report", () => {
    const state = kickoff({ managedSide: "home" })
    advanceMinute(state)
    applySubstitution(state, "home", onPitchFor(state, "home")[7], benchFor(state, "home")[0])
    playToEnd(state)
    const { stats } = finishLiveMatch(state)
    expect(stats.substitutions?.some((s) => s.side === "home")).toBe(true)
  })

  it("produces a result the watched-match stash accepts", () => {
    const state = kickoff()
    playToEnd(state)
    const { result, stats } = finishLiveMatch(state)

    const key = pendingKey("m1", 1)
    stashWatchedMatch(key, {
      home: result.home,
      away: result.away,
      ...(result.ft ? { ft: result.ft } : {}),
      ...(result.reds ? { reds: result.reds } : {}),
      stats,
    })
    // The commit path re-checks the score before applying the stash, so this
    // is the assertion that a managed match survives being saved.
    const committed = { home: result.home, away: result.away }
    expect(claimWatchedMatch(key, committed)).toBe(stats)
  })

  it("carries extra time and the shootout onto the result", () => {
    let checked = false
    for (let i = 0; i < 300 && !checked; i++) {
      const state = kickoff({ requiresWinner: true })
      playToEnd(state)
      if (!state.shootout) continue
      checked = true
      const { result, stats } = finishLiveMatch(state)
      expect(result.ft).toEqual(state.ft)
      expect(result.penHome).toBe(state.shootout.penHome)
      expect(result.penAway).toBe(state.shootout.penAway)
      expect(stats.shootout?.length).toBe(state.shootout.kicks.length)
    }
    expect(checked).toBe(true)
  })
})

describe("with injuries switched off", () => {
  it("never forces a change", () => {
    setSimConfig({ injuriesEnabled: false })
    for (let i = 0; i < 40; i++) {
      const state = kickoff({ managedSide: "home" })
      playToEnd(state)
      expect(state.home.subsUsed).toBe(0)
    }
  })
})

describe("liveFatigueByPlayer", () => {
  it("reads the pre-match figure for everyone before a minute has been played", () => {
    const homeFatigue = new Map(squad("h").map((p) => [p.id, 0.2]))
    const state = kickoff({ homeFatigue })
    const live = liveFatigueByPlayer(state, "home")
    for (const slot of onPitchFor(state, "home")) {
      expect(live.get(slot.playerId!)).toBeCloseTo(0.2, 5)
    }
  })

  it("climbs for whoever is actually out there, and keeps the bench at its pre-match figure", () => {
    const homeFatigue = new Map(squad("h").map((p) => [p.id, 0]))
    const state = kickoff({ managedSide: "home", homeFatigue })
    for (let i = 0; i < 45; i++) advanceMinute(state)

    const live = liveFatigueByPlayer(state, "home")
    for (const slot of onPitchFor(state, "home")) {
      expect(live.get(slot.playerId!)).toBeGreaterThan(0)
    }
    for (const player of benchFor(state, "home")) {
      expect(live.get(player.id)).toBe(0)
    }
  })

  it("reads a substitute as fresher than the starter he replaced, minute for minute", () => {
    // Injuries roll their own, unrelated substitutions; switched off so the
    // only sub in this match is the one the test itself makes. A red card
    // can still take an original starter off the pitch, so each attempt
    // checks for one still out there before comparing, rather than assuming
    // it survived ninety-odd minutes unscathed.
    setSimConfig({ injuriesEnabled: false })
    let checked = false
    for (let seed = 0; seed < 30 && !checked; seed++) {
      const homeFatigue = new Map(squad("h").map((p) => [p.id, 0]))
      const state = kickoff({ managedSide: "home", homeFatigue })
      const startingIds = new Set(onPitchFor(state, "home").map((s) => s.playerId))
      for (let i = 0; i < 60; i++) advanceMinute(state)

      const outSlot = onPitchFor(state, "home")[0]
      const inPlayer = benchFor(state, "home")[0]
      applySubstitution(state, "home", outSlot, inPlayer)

      for (let i = 0; i < 20; i++) advanceMinute(state)

      const untouched = onPitchFor(state, "home").find(
        (s) => s.playerId && s.playerId !== inPlayer.id && startingIds.has(s.playerId)
      )
      if (!untouched) continue
      checked = true

      const live = liveFatigueByPlayer(state, "home")
      const substitute = live.get(inPlayer.id)!
      const starter = live.get(untouched.playerId!)!
      expect(substitute).toBeLessThan(starter)
    }
    expect(checked).toBe(true)
  })
})

describe("fatigue raises injury risk", () => {
  it("an exhausted side picks up more injuries than a fresh one, over many matches", () => {
    setSimConfig({ injuriesEnabled: true, injuryFatigueImpact: true })

    // Seeded: 150 unseeded matches a side left the two counts close enough
    // that the fresh side occasionally came out ahead by chance.
    function injuryCount(fatigue: number): number {
      const rng = makeRng(2026)
      const fatigueMap = new Map(squad("h").map((p) => [p.id, fatigue]))
      let count = 0
      for (let i = 0; i < 150; i++) {
        const state = kickoff({ homeFatigue: fatigueMap }, rng)
        playToEnd(state, rng)
        count += state.home.state.subs.filter((s) => s.reason === "injury").length
      }
      return count
    }

    const fresh = injuryCount(0)
    const exhausted = injuryCount(1)
    expect(exhausted).toBeGreaterThan(fresh)
  })
})

describe("the statistics counted during a match", () => {
  it("only ever grow, and never show fewer shots than goals", () => {
    for (let seed = 1; seed <= 60; seed++) {
      const rng = makeRng(seed)
      const state = kickoff({}, rng)
      let before = liveTeamStats(state.stats)
      while (!state.finished) {
        advanceMinute(state, rng)
        const now = liveTeamStats(state.stats)
        for (const key of ["shots", "onTarget", "corners", "fouls", "xg", "bigChances"] as const) {
          expect(now[key][0]).toBeGreaterThanOrEqual(before[key][0])
          expect(now[key][1]).toBeGreaterThanOrEqual(before[key][1])
        }
        expect(now.onTarget[0]).toBeGreaterThanOrEqual(state.score.home)
        expect(now.onTarget[1]).toBeGreaterThanOrEqual(state.score.away)
        expect(now.shots[0]).toBeGreaterThanOrEqual(now.onTarget[0])
        expect(now.shots[1]).toBeGreaterThanOrEqual(now.onTarget[1])
        before = now
      }
    }
  })

  it("are the ones the final report shows", () => {
    const state = kickoff()
    playToEnd(state)
    expect(finishLiveMatch(state).stats.team).toEqual(liveTeamStats(state.stats))
  })

  it("average what a simulated match of the same score gets", () => {
    const rng = makeRng(7)
    // Neutral tactics: the bulk generator does not know what either side plays.
    const coach: Coach = { name: "c", power: 50, formation: "4-4-2", style: "balanced" }
    const sides = { homeTeam: team("h", 60, coach), awayTeam: team("a", 60, coach) }
    const total = { live: { shots: 0, onTarget: 0 }, bulk: { shots: 0, onTarget: 0 } }
    for (let i = 0; i < 600; i++) {
      const state = kickoff({ ...sides, homeAdvantage: 0 }, rng)
      playToEnd(state, rng)
      const live = liveTeamStats(state.stats)
      const bulk = generateTeamStats(60, 60, state.score.home, state.score.away, rng)
      for (const key of ["shots", "onTarget"] as const) {
        total.live[key] += live[key][0] + live[key][1]
        total.bulk[key] += bulk[key][0] + bulk[key][1]
      }
    }
    expect(Math.abs(total.live.shots / total.bulk.shots - 1)).toBeLessThan(0.1)
    expect(Math.abs(total.live.onTarget / total.bulk.onTarget - 1)).toBeLessThan(0.1)
  })
})

describe("an injury on the managed side", () => {
  /** Plays seeded matches until the managed side has somebody hurt. */
  function untilInjured(): LiveMatchState {
    for (let seed = 1; seed < 500; seed++) {
      const rng = makeRng(seed)
      const state = kickoff({ managedSide: "home", askOnInjury: true }, rng)
      while (!state.finished && !state.pendingInjury) advanceMinute(state, rng)
      if (state.pendingInjury && !state.finished) return state
    }
    throw new Error("nobody was ever injured")
  }

  it("waits for the manager's choice, and sends that player on", () => {
    const state = untilInjured()
    const { slot } = state.pendingInjury!
    expect(onPitchFor(state, "home")).toContain(slot)

    const choice = benchFor(state, "home")[0]
    resolveInjury(state, choice)

    expect(state.pendingInjury).toBeUndefined()
    expect(state.home.state.subs.at(-1)).toMatchObject({
      outSlot: slot,
      reason: "injury",
      inSlot: { playerId: choice.id },
    })
  })

  it("is answered by the bench when the match plays on", () => {
    const state = untilInjured()
    const { slot } = state.pendingInjury!
    advanceMinute(state)
    expect(state.home.state.subs.some((s) => s.outSlot === slot)).toBe(true)
  })

  it("brings on a player of the same position whenever there is one", () => {
    for (let seed = 1; seed <= 400; seed++) {
      const rng = makeRng(seed)
      // Outfielders strong enough to beat the reserve keeper even with the penalty.
      const homeSquad = squad("h", 18, 90).map((p, i) => (i === 11 ? { ...p, power: 30 } : p))
      const state = kickoff({ homeSquad, managedSide: "home" }, rng)
      const at = new Map(homeSquad.map((p) => [p.id, p.position]))
      playToEnd(state, rng)
      const [first] = state.home.state.subs
      if (first) expect(at.get(first.inSlot.playerId!)).toBe(first.outSlot.position)
    }
  })
})
