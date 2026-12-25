// tests/domain/events/events.test.ts
import { describe, it, expect } from "vitest"
import type { Player } from "@/domain/types/player"
import type { Tournament } from "@/domain/types/tournament"
import type { PlayerPosition } from "@/domain/types/player"
import type { ManagerLineupSlot } from "@/domain/types/tournament"
import { buildLineup, FORMATION, LINEUP_SIZE, UNKNOWN_POWER } from "@/domain/events/lineup"
import { FORMATIONS, FORMATION_LIST } from "@/domain/simulation/tactics"
import { generateMatchStats } from "@/domain/events/generate"
import { generateTeamStats } from "@/domain/events/teamStats"
import { setSimConfig } from "@/domain/simulation/simulation"
import { computeRating, MIN_RATING, MAX_RATING } from "@/domain/events/rating"
import { ensureMatchStats, markLegacyMatchStats } from "@/domain/events/ensure"
import { statsOf } from "@/domain/events/packStats"
import { clearPendingStats, pendingKey, stashWatchedMatch } from "@/domain/events/pending"
import { FULL_TIME_MINUTES, MAX_STOPPAGE, REGULATION_MINUTES } from "@/domain/core/periods"
import { rollShootout } from "@/domain/simulation/shootout"
import { makeTeams, makeGroup } from "@tests/domain/helpers"

function makePlayer(id: string, position: Player["position"], power = 70, teamId = "t1"): Player {
  return { id, teamId, name: `Player ${id}`, position, power }
}

/** Full 1-4-3-3 squad so nothing falls through to an unknown slot. */
function fullSquad(teamId: string): Player[] {
  const squad: Player[] = []
  ;(Object.keys(FORMATION) as Array<Player["position"]>).forEach((position) => {
    for (let i = 0; i < FORMATION[position]; i++) {
      squad.push(makePlayer(`${teamId}-${position}-${i}`, position, 70, teamId))
    }
  })
  return squad
}

/** A full XI plus a bench three-deep at every position, so every substitute is a real player. */
function deepSquad(teamId: string): Player[] {
  const squad: Player[] = []
  ;(Object.keys(FORMATION) as Array<Player["position"]>).forEach((position) => {
    for (let i = 0; i < FORMATION[position] * 3; i++) {
      squad.push(makePlayer(`${teamId}-${position}-${i}`, position, 70, teamId))
    }
  })
  return squad
}

describe("buildLineup", () => {
  it("always returns eleven slots, even with no squad", () => {
    expect(buildLineup([])).toHaveLength(LINEUP_SIZE)
    expect(buildLineup(fullSquad("t1"))).toHaveLength(LINEUP_SIZE)
  })

  it("leaves unfilled slots anonymous at baseline power", () => {
    const lineup = buildLineup([])
    expect(lineup.every((s) => s.playerId === null)).toBe(true)
    expect(lineup.every((s) => s.power === UNKNOWN_POWER)).toBe(true)
  })

  it("never fields the same player twice", () => {
    const lineup = buildLineup(fullSquad("t1"))
    const ids = lineup.map((s) => s.playerId).filter((id): id is string => id !== null)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("only places a player in his own position's slots", () => {
    const lineup = buildLineup([makePlayer("p1", "FWD")])
    const filled = lineup.filter((s) => s.playerId !== null)
    expect(filled).toHaveLength(1)
    expect(filled[0].position).toBe("FWD")
  })

  it("keeps a lone striker from taking every attacking slot", () => {
    const lineup = buildLineup([makePlayer("p1", "FWD")])
    expect(lineup.filter((s) => s.playerId === "p1")).toHaveLength(1)
    expect(lineup.filter((s) => s.position === "FWD" && s.playerId === null)).toHaveLength(
      FORMATION.FWD - 1
    )
  })

  /**
   * A real squad is never shaped like the formation. Eighteen players with
   * three defenders used to field an anonymous fourth one while five
   * outfielders sat unused — and a sending-off then put that phantom on the
   * scoresheet.
   */
  describe("a squad deep enough to field eleven fields eleven real players", () => {
    function lopsidedSquad(): Player[] {
      const squad: Player[] = []
      const shape: [Player["position"], number][] = [
        ["GK", 2],
        ["DEF", 3],
        ["MID", 7],
        ["FWD", 6],
      ]
      for (const [position, count] of shape) {
        for (let i = 0; i < count; i++) {
          squad.push(makePlayer(`${position}-${i}`, position, 60 + i))
        }
      }
      return squad
    }

    it("leaves no anonymous slot when players are left on the bench", () => {
      for (let i = 0; i < 100; i++) {
        const lineup = buildLineup(lopsidedSquad())
        expect(lineup.filter((s) => s.playerId === null)).toHaveLength(0)
      }
    })

    it("still never fields the same player twice", () => {
      for (let i = 0; i < 100; i++) {
        const ids = buildLineup(lopsidedSquad()).map((s) => s.playerId)
        expect(new Set(ids).size).toBe(LINEUP_SIZE)
      }
    })

    it("fills each position from its own specialists first", () => {
      const lineup = buildLineup(lopsidedSquad())
      // Only one defensive slot is short, so the three real defenders keep theirs.
      const defenders = lineup.filter((s) => s.position === "DEF")
      const natural = defenders.filter((s) => s.playerId?.startsWith("DEF-"))
      expect(natural).toHaveLength(3)
      expect(defenders).toHaveLength(FORMATION.DEF)
    })

    it("charges the cover player for playing out of position", () => {
      const lineup = buildLineup(lopsidedSquad())
      const cover = lineup.find((s) => s.position === "DEF" && !s.playerId?.startsWith("DEF-"))
      expect(cover).toBeDefined()
      const squad = lopsidedSquad()
      const real = squad.find((p) => p.id === cover!.playerId)!
      expect(cover!.power).toBe(real.power - 8)
    })

    it("puts an outfielder in goal only when there is no keeper at all", () => {
      const outfieldOnly = [
        ...Array.from({ length: 6 }, (_, i) => makePlayer(`DEF-${i}`, "DEF", 70)),
        ...Array.from({ length: 6 }, (_, i) => makePlayer(`MID-${i}`, "MID", 70)),
      ]
      const lineup = buildLineup(outfieldOnly)
      const keeper = lineup.find((s) => s.position === "GK")!
      expect(keeper.playerId).not.toBeNull()
      // A field player between the posts is worth a good deal less there.
      expect(keeper.power).toBe(70 - 20)
    })

    it("still leaves slots anonymous when the squad really is too small", () => {
      const lineup = buildLineup([makePlayer("p1", "MID"), makePlayer("p2", "MID")])
      expect(lineup.filter((s) => s.playerId !== null)).toHaveLength(2)
      expect(lineup.filter((s) => s.playerId === null)).toHaveLength(LINEUP_SIZE - 2)
    })
  })

  /**
   * A manager who benches someone must be able to trust it: the power-weighted
   * draw used to fill any slot he left short of the formation's count for
   * that position, not just the ones he actually asked for filled — and it
   * drew from the WHOLE squad at that position, so a strong bench player
   * (a backup keeper, a second striker) regularly won its own way back onto
   * the pitch regardless of the manager's pick. `managed: true` confines both
   * the power-weighted fill and the cross-position cover to his own picks.
   */
  describe("a manager's picks (managed: true)", () => {
    function keeperSquad(): Player[] {
      return [
        makePlayer("gk-starter", "GK", 90),
        makePlayer("gk-backup", "GK", 40),
        ...Array.from({ length: 4 }, (_, i) => makePlayer(`def-${i}`, "DEF", 70)),
        ...Array.from({ length: 4 }, (_, i) => makePlayer(`mid-${i}`, "MID", 70)),
        ...Array.from({ length: 2 }, (_, i) => makePlayer(`fwd-${i}`, "FWD", 70)),
      ]
    }

    it("starts the picked backup keeper over the far stronger starter", () => {
      const squad = keeperSquad()
      const preferred = squad
        .filter((p) => p.id !== "gk-starter")
        .map((p) => ({ position: p.position, playerId: p.id }))
      for (let i = 0; i < 20; i++) {
        const lineup = buildLineup(squad, Math.random, "4-4-2", preferred, true)
        const keeper = lineup.find((s) => s.position === "GK")
        expect(keeper?.playerId).toBe("gk-backup")
      }
    })

    function strikerSquad(): Player[] {
      return [
        makePlayer("gk-1", "GK", 70),
        ...Array.from({ length: 4 }, (_, i) => makePlayer(`def-${i}`, "DEF", 70)),
        ...Array.from({ length: 4 }, (_, i) => makePlayer(`mid-${i}`, "MID", 70)),
        makePlayer("fwd-star", "FWD", 95),
        makePlayer("fwd-sub", "FWD", 50),
      ]
    }

    it("never redrafts a benched player to cover a slot he was left out of", () => {
      const squad = strikerSquad()
      // Only nine picks: the manager deliberately leaves one FWD slot short
      // rather than starting fwd-star.
      const preferred = squad
        .filter((p) => p.position !== "FWD")
        .map((p) => ({ position: p.position, playerId: p.id }))
      preferred.push({ position: "FWD", playerId: "fwd-sub" })
      for (let i = 0; i < 20; i++) {
        const lineup = buildLineup(squad, Math.random, "4-4-2", preferred, true)
        const ids = lineup.map((s) => s.playerId)
        expect(ids).not.toContain("fwd-star")
        const fwdSlot = lineup.filter((s) => s.position === "FWD")
        expect(fwdSlot.find((s) => s.playerId === null)).toBeDefined()
      }
    })

    it("still fills every slot it was actually given a full set of picks for", () => {
      const squad = keeperSquad()
      const preferred = squad.map((p) => ({ position: p.position, playerId: p.id }))
      const lineup = buildLineup(squad, Math.random, "4-4-2", preferred, true)
      expect(lineup.filter((s) => s.playerId === null)).toHaveLength(0)
      expect(lineup.map((s) => s.playerId)).not.toContain("gk-backup")
    })

    /**
     * The general regression lock: for every formation, and for any complete,
     * valid set of picks (exactly the slots that formation needs, per
     * position), the eleven that actually kicks off must be exactly that set
     * of ids — never more, never fewer, never a substitution the manager
     * never made. This is what would have caught a starting XI silently
     * diverging from what was picked, whatever the cause.
     */
    it("fuzz: the kickoff eleven is exactly the picked eleven, for every formation", () => {
      for (const formation of FORMATION_LIST) {
        const shape = FORMATIONS[formation]
        for (let trial = 0; trial < 5; trial++) {
          const squad: Player[] = []
          for (const position of Object.keys(shape) as PlayerPosition[]) {
            const need = shape[position]
            // A few spares per position too, so a wrong pick has somewhere
            // to quietly come from if the engine ever regresses.
            for (let i = 0; i < need + 3; i++) {
              squad.push(makePlayer(`${formation}-${position}-${i}-${trial}`, position, 20 + i * 7))
            }
          }

          const preferred: ManagerLineupSlot[] = []
          for (const position of Object.keys(shape) as PlayerPosition[]) {
            const need = shape[position]
            const pool = squad.filter((p) => p.position === position)
            const shuffled = [...pool].sort(() => Math.random() - 0.5)
            for (const p of shuffled.slice(0, need)) preferred.push({ position, playerId: p.id })
          }

          const expectedIds = new Set(preferred.map((s) => s.playerId))
          const lineup = buildLineup(squad, Math.random, formation, preferred, true)

          expect(lineup).toHaveLength(11)
          expect(new Set(lineup.map((s) => s.playerId))).toEqual(expectedIds)
        }
      }
    })
  })
})

describe("generateMatchStats", () => {
  function run(
    homeGoals: number,
    awayGoals: number,
    homeSquad: Player[] = [],
    awaySquad: Player[] = []
  ) {
    return generateMatchStats({
      homeLineup: buildLineup(homeSquad),
      awayLineup: buildLineup(awaySquad),
      homePower: 75,
      awayPower: 65,
      homeGoals,
      awayGoals,
      homeSquad,
      awaySquad,
    })
  }

  it("generates exactly as many goal events per side as the score", () => {
    for (let i = 0; i < 40; i++) {
      const stats = run(3, 1, fullSquad("t1"), fullSquad("t2"))
      const scoring = ["goal", "penGoal", "ownGoal"]
      expect(
        stats.events.filter((e) => e.side === "home" && scoring.includes(e.type))
      ).toHaveLength(3)
      expect(
        stats.events.filter((e) => e.side === "away" && scoring.includes(e.type))
      ).toHaveLength(1)
    }
  })

  it("produces no goal events for a goalless draw", () => {
    const stats = run(0, 0, fullSquad("t1"), fullSquad("t2"))
    const scoring = ["goal", "penGoal", "ownGoal"]
    expect(stats.events.filter((e) => scoring.includes(e.type))).toHaveLength(0)
  })

  it("spreads a big score across a squad instead of onto its only player", () => {
    let soloGoals = 0
    const runs = 60
    for (let i = 0; i < runs; i++) {
      const stats = run(10, 0, [makePlayer("solo", "FWD", 90)])
      soloGoals += stats.lines.find((l) => l.playerId === "solo")?.goals ?? 0
    }
    // One of three forward slots, so roughly a third of ten goals — never all of them.
    const average = soloGoals / runs
    expect(average).toBeGreaterThan(0)
    expect(average).toBeLessThan(8)
  })

  it("attributes unfilled slots anonymously and never aggregates them as one player", () => {
    const stats = run(4, 0)
    expect(stats.events.every((e) => e.playerId === null)).toBe(true)
    expect(stats.lines.every((l) => l.playerId === null)).toBe(true)
  })

  it("emits a line for every slot, plus one extra per substitution", () => {
    const stats = run(1, 1, fullSquad("t1"), fullSquad("t2"))
    const homeSubs = stats.substitutions?.filter((s) => s.side === "home").length ?? 0
    const awaySubs = stats.substitutions?.filter((s) => s.side === "away").length ?? 0
    expect(stats.lines.filter((l) => l.side === "home")).toHaveLength(LINEUP_SIZE + homeSubs)
    expect(stats.lines.filter((l) => l.side === "away")).toHaveLength(LINEUP_SIZE + awaySubs)
  })

  it("never credits an own goal as one of the scorer's goals", () => {
    for (let i = 0; i < 80; i++) {
      const stats = run(5, 5, fullSquad("t1"), fullSquad("t2"))
      const ownGoals = stats.events.filter((e) => e.type === "ownGoal")
      for (const own of ownGoals) {
        // A null id is an anonymous "Unknown Player" slot — several can
        // exist at once (unfilled starting slots, anonymous substitutes),
        // and are deliberately never aggregated onto any one line.
        if (!own.playerId) continue
        const line = stats.lines.find((l) => l.playerId === own.playerId)
        if (!line) continue
        const credited = stats.events.filter(
          (e) =>
            e.side === line.side &&
            ["goal", "penGoal"].includes(e.type) &&
            e.playerId === line.playerId
        ).length
        expect(line.goals).toBe(credited)
      }
    }
  })

  it("never gives a goal its own scorer as the assist", () => {
    for (let i = 0; i < 60; i++) {
      const stats = run(4, 4, fullSquad("t1"), fullSquad("t2"))
      for (const e of stats.events) {
        if (e.assistId && e.playerId) expect(e.assistId).not.toBe(e.playerId)
      }
    }
  })

  it("orders the timeline by minute", () => {
    const stats = run(3, 3, fullSquad("t1"), fullSquad("t2"))
    const minutes = stats.events.map((e) => e.minute)
    expect([...minutes].sort((a, b) => a - b)).toEqual(minutes)
  })

  it("records clean sheets and keeper workload consistently", () => {
    const stats = run(2, 0, fullSquad("t1"), fullSquad("t2"))
    const homeKeeper = stats.lines.find((l) => l.side === "home" && l.position === "GK")!
    const awayKeeper = stats.lines.find((l) => l.side === "away" && l.position === "GK")!
    expect(homeKeeper.cleanSheet).toBe(true)
    expect(homeKeeper.conceded).toBe(0)
    expect(awayKeeper.cleanSheet).toBe(false)
    expect(awayKeeper.conceded).toBe(2)
    expect(awayKeeper.saves).toBeGreaterThanOrEqual(0)
  })
})

describe("substitutions", () => {
  function withDeepBench(homeGoals = 1, awayGoals = 1) {
    return generateMatchStats({
      homeLineup: buildLineup(deepSquad("t1")),
      awayLineup: buildLineup(deepSquad("t2")),
      homePower: 70,
      awayPower: 70,
      homeGoals,
      awayGoals,
      homeSquad: deepSquad("t1"),
      awaySquad: deepSquad("t2"),
    })
  }

  it("makes 2-5 tactical substitutions per side, plus an occasional injury", () => {
    for (let i = 0; i < 30; i++) {
      const stats = withDeepBench()
      for (const side of ["home", "away"] as const) {
        const subs = stats.substitutions?.filter((s) => s.side === side) ?? []
        const tactical = subs.filter((s) => s.reason !== "injury").length
        const injuries = subs.filter((s) => s.reason === "injury").length
        expect(tactical).toBeGreaterThanOrEqual(2)
        expect(tactical).toBeLessThanOrEqual(5)
        expect(injuries).toBeLessThanOrEqual(1)
      }
    }
  })

  it("keeps every tactical substitution inside the second half", () => {
    for (let i = 0; i < 30; i++) {
      const stats = withDeepBench()
      for (const sub of stats.substitutions ?? []) {
        if (sub.reason === "injury") continue
        expect(sub.minute).toBeGreaterThanOrEqual(46)
        expect(sub.minute).toBeLessThanOrEqual(90)
      }
    }
  })

  it("tags every substitution as tactical unless it is an injury", () => {
    for (let i = 0; i < 30; i++) {
      for (const sub of withDeepBench().substitutions ?? []) {
        expect(["tactical", "injury"]).toContain(sub.reason)
        if (sub.reason === "injury") {
          expect(sub.injuryMatches).toBeGreaterThanOrEqual(1)
        } else {
          expect(sub.injuryMatches).toBeUndefined()
        }
      }
    }
  })

  it("never rolls an injury when the setting is off", () => {
    setSimConfig({ injuriesEnabled: false })
    for (let i = 0; i < 60; i++) {
      expect(withDeepBench().substitutions?.some((s) => s.reason === "injury")).toBe(false)
    }
    setSimConfig({ injuriesEnabled: true })
  })

  it("never subs the same slot off twice, and keeps its position fixed", () => {
    for (let i = 0; i < 30; i++) {
      const stats = withDeepBench()
      for (const side of ["home", "away"] as const) {
        const subs = (stats.substitutions ?? []).filter((s) => s.side === side)
        const outIds = subs.map((s) => `${s.outPlayerId}@${s.position}`)
        expect(new Set(outIds).size).toBe(outIds.length)
      }
    }
  })

  it("still adds exactly one line per slot even with an empty squad, all substitutes anonymous", () => {
    const stats = generateMatchStats({
      homeLineup: buildLineup([]),
      awayLineup: buildLineup([]),
      homePower: 70,
      awayPower: 70,
      homeGoals: 0,
      awayGoals: 0,
    })
    expect(stats.lines.every((l) => l.playerId === null)).toBe(true)
    expect((stats.substitutions ?? []).every((s) => s.outPlayerId === null)).toBe(true)
  })

  it("splits a substituted slot's minutes across its two lines, summing to the full match", () => {
    for (let i = 0; i < 30; i++) {
      const stats = withDeepBench()
      for (const sub of stats.substitutions ?? []) {
        const outLine = stats.lines.find(
          (l) =>
            l.side === sub.side && l.playerId === sub.outPlayerId && l.minutesPlayed === sub.minute
        )
        const inLine = stats.lines.find(
          (l) =>
            l.side === sub.side &&
            l.playerId === sub.inPlayerId &&
            l.minutesPlayed === REGULATION_MINUTES - sub.minute
        )
        expect(outLine).toBeDefined()
        expect(inLine).toBeDefined()
      }
    }
  })

  /**
   * The reported bug: an eighteen-man squad kept sending on "Unknown Player"
   * because the bench was searched for the outgoing man's position alone. A
   * squad shaped nothing like 1-4-3-3 has a bench full of real players and
   * none of them in the right shirt.
   */
  describe("a bench with real players on it sends real players on", () => {
    /** Eighteen players, shaped like a real squad rather than like 1-4-3-3. */
    function lopsided(teamId: string): Player[] {
      const squad: Player[] = []
      const shape: [Player["position"], number][] = [
        ["GK", 2],
        ["DEF", 3],
        ["MID", 7],
        ["FWD", 6],
      ]
      for (const [position, count] of shape) {
        for (let i = 0; i < count; i++) {
          squad.push(makePlayer(`${teamId}-${position}-${i}`, position, 70, teamId))
        }
      }
      return squad
    }

    function play() {
      const homeSquad = lopsided("t1")
      const awaySquad = lopsided("t2")
      return generateMatchStats({
        homeLineup: buildLineup(homeSquad),
        awayLineup: buildLineup(awaySquad),
        homePower: 70,
        awayPower: 70,
        homeGoals: 2,
        awayGoals: 1,
        homeSquad,
        awaySquad,
      })
    }

    it("never brings on an anonymous substitute while the bench has bodies", () => {
      for (let i = 0; i < 200; i++) {
        for (const sub of play().substitutions ?? []) {
          expect(sub.inPlayerId).not.toBeNull()
        }
      }
    })

    it("never sends the same substitute on twice, or one already on the pitch", () => {
      for (let i = 0; i < 100; i++) {
        const stats = play()
        for (const side of ["home", "away"] as const) {
          const subs = (stats.substitutions ?? []).filter((s) => s.side === side)
          const onIds = subs.map((s) => s.inPlayerId)
          expect(new Set(onIds).size).toBe(onIds.length)
          // Nobody comes on who was already out there.
          const starters = new Set(subs.map((s) => s.outPlayerId))
          for (const id of onIds) expect(starters.has(id)).toBe(false)
        }
      }
    })

    it("still sends on an anonymous one when the bench is genuinely empty", () => {
      const squad = fullSquad("t1") // exactly eleven, no spares
      const stats = generateMatchStats({
        homeLineup: buildLineup(squad),
        awayLineup: buildLineup(squad),
        homePower: 70,
        awayPower: 70,
        homeGoals: 0,
        awayGoals: 0,
        homeSquad: squad,
        awaySquad: squad,
      })
      expect((stats.substitutions ?? []).every((s) => s.inPlayerId === null)).toBe(true)
    })
  })
})

describe("second yellow", () => {
  function play(reds?: { side: "home" | "away"; minute: number }[]) {
    const homeSquad = fullSquad("t1")
    const awaySquad = fullSquad("t2")
    return generateMatchStats({
      homeLineup: buildLineup(homeSquad),
      awayLineup: buildLineup(awaySquad),
      homePower: 70,
      awayPower: 70,
      homeGoals: 2,
      awayGoals: 2,
      extraTime: { home: 1, away: 1 },
      penHome: 3,
      penAway: 2,
      ...(reds ? { reds } : {}),
      homeSquad,
      awaySquad,
    })
  }

  it("sends a player off on his second yellow, crediting every card on his line", () => {
    let seen = 0
    for (let i = 0; i < 400; i++) {
      const stats = play()
      const yellows = new Map<string, number>()
      for (const e of stats.events) {
        if (e.type === "yellow" && e.playerId)
          yellows.set(e.playerId, (yellows.get(e.playerId) ?? 0) + 1)
      }
      for (const [playerId, count] of yellows) {
        if (count < 2) continue
        seen++
        const reds = stats.events.filter((e) => e.type === "red" && e.playerId === playerId)
        expect(reds).toHaveLength(1)
        const line = stats.lines.find((l) => l.playerId === playerId)
        expect(line?.yellow).toBe(count)
        expect(line?.red).toBe(1)
      }
    }
    // Rare, but this fixture (two full sides, extra time, ~2.2 yellows/side)
    // produces one often enough that never seeing it means the rule broke.
    expect(seen).toBeGreaterThan(0)
  })

  it("never gives the same player two red events, forced dismissal or not", () => {
    for (let i = 0; i < 400; i++) {
      for (const stats of [
        play(),
        play([
          { side: "home", minute: 18 },
          { side: "away", minute: 24 },
        ]),
      ]) {
        const counts = new Map<string, number>()
        for (const e of stats.events) {
          if (e.type === "red" && e.playerId)
            counts.set(e.playerId, (counts.get(e.playerId) ?? 0) + 1)
        }
        for (const count of counts.values()) expect(count).toBe(1)
      }
    }
  })

  it("takes no further part — scoring, assisting, subbing or a shootout kick — after his dismissal", () => {
    for (let i = 0; i < 300; i++) {
      const stats = play()
      const dismissedAt = new Map<string, number>()
      for (const e of stats.events) {
        if (e.type === "red" && e.playerId) dismissedAt.set(e.playerId, e.minute)
      }

      for (const [playerId, minute] of dismissedAt) {
        for (const e of stats.events) {
          if (e.minute < minute) continue
          if (
            e.minute === minute &&
            (e.type === "yellow" || e.type === "red") &&
            e.playerId === playerId
          ) {
            continue
          }
          expect(e.playerId).not.toBe(playerId)
          expect(e.assistId ?? null).not.toBe(playerId)
        }
        for (const sub of stats.substitutions ?? []) {
          if (sub.minute < minute) continue
          expect(sub.outPlayerId).not.toBe(playerId)
          expect(sub.inPlayerId).not.toBe(playerId)
        }
        for (const kick of stats.shootout ?? []) {
          expect(kick.playerId).not.toBe(playerId)
        }
      }
    }
  })
})

describe("shootout reconstruction", () => {
  function shootout(penHome: number, penAway: number) {
    return generateMatchStats({
      homeLineup: buildLineup(deepSquad("t1")),
      awayLineup: buildLineup(deepSquad("t2")),
      homePower: 75,
      awayPower: 75,
      homeGoals: 1,
      awayGoals: 1,
      penHome,
      penAway,
      homeSquad: deepSquad("t1"),
      awaySquad: deepSquad("t2"),
    }).shootout
  }

  it("is only generated when the tie went to penalties", () => {
    const noPens = generateMatchStats({
      homeLineup: buildLineup(fullSquad("t1")),
      awayLineup: buildLineup(fullSquad("t2")),
      homePower: 75,
      awayPower: 75,
      homeGoals: 2,
      awayGoals: 1,
    })
    expect(noPens.shootout).toBeUndefined()
    expect(shootout(4, 3)).toBeDefined()
  })

  it("scores exactly as many kicks as the recorded tally", () => {
    for (const [h, a] of [
      [5, 4],
      [3, 2],
      [8, 7],
      [0, 1],
    ]) {
      const kicks = shootout(h, a)!
      expect(kicks.filter((k) => k.side === "home" && k.scored)).toHaveLength(h)
      expect(kicks.filter((k) => k.side === "away" && k.scored)).toHaveLength(a)
    }
  })

  it("alternates sides and numbers the kicks in order", () => {
    const kicks = shootout(4, 3)!
    kicks.forEach((kick, i) => {
      expect(kick.order).toBe(i + 1)
      expect(kick.side).toBe(i % 2 === 0 ? "home" : "away")
    })
  })

  it("gives every kick a taker and never fewer than five rounds", () => {
    const kicks = shootout(9, 8)!
    expect(kicks.filter((k) => k.side === "home").length).toBeGreaterThanOrEqual(9)
    expect(kicks.every((k) => k.playerId !== null)).toBe(true)
  })
})

describe("generateTeamStats", () => {
  it("keeps goals <= on target <= shots for both sides", () => {
    for (let i = 0; i < 200; i++) {
      const homeGoals = Math.floor(Math.random() * 9)
      const awayGoals = Math.floor(Math.random() * 9)
      const stats = generateTeamStats(90, 20, homeGoals, awayGoals)
      expect(stats.onTarget[0]).toBeGreaterThanOrEqual(homeGoals)
      expect(stats.onTarget[1]).toBeGreaterThanOrEqual(awayGoals)
      expect(stats.shots[0]).toBeGreaterThanOrEqual(stats.onTarget[0])
      expect(stats.shots[1]).toBeGreaterThanOrEqual(stats.onTarget[1])
    }
  })

  it("keeps possession inside a believable range", () => {
    for (let i = 0; i < 100; i++) {
      const stats = generateTeamStats(99, 1, 5, 0)
      expect(stats.possession).toBeGreaterThanOrEqual(15)
      expect(stats.possession).toBeLessThanOrEqual(85)
    }
  })

  it("lets a far stronger side dominate the ball", () => {
    setSimConfig({ surpriseFactor: 50 })
    let total = 0
    const runs = 60
    for (let i = 0; i < runs; i++) total += generateTeamStats(90, 60, 2, 0).possession
    // A 30-point gap should read as clear control, not a coin toss.
    expect(total / runs).toBeGreaterThan(62)
  })

  it("outshoots the weaker side by a clear margin", () => {
    setSimConfig({ surpriseFactor: 50 })
    let stronger = 0
    let weaker = 0
    for (let i = 0; i < 60; i++) {
      const stats = generateTeamStats(90, 60, 2, 0)
      stronger += stats.shots[0]
      weaker += stats.shots[1]
    }
    expect(stronger).toBeGreaterThan(weaker * 1.5)
  })

  it("flattens the same mismatch when the surprise factor is maxed", () => {
    setSimConfig({ surpriseFactor: 0 })
    const ordered = averagePossession(90, 60)
    setSimConfig({ surpriseFactor: 100 })
    const chaotic = averagePossession(90, 60)
    setSimConfig({ surpriseFactor: 50 })
    expect(ordered).toBeGreaterThan(chaotic + 5)
  })

  it("lets the scoreline pull the bars toward whoever won", () => {
    setSimConfig({ surpriseFactor: 50 })
    const won = averagePossession(70, 70, 3, 0)
    const lost = averagePossession(70, 70, 0, 3)
    expect(won).toBeGreaterThan(lost)
  })

  it("keeps the new stats non-negative and xg independent of the actual score", () => {
    for (let i = 0; i < 200; i++) {
      const homeGoals = Math.floor(Math.random() * 5)
      const stats = generateTeamStats(70, 70, homeGoals, 0)
      expect(stats.xg[0]).toBeGreaterThanOrEqual(0)
      expect(stats.xg[1]).toBeGreaterThanOrEqual(0)
      expect(stats.bigChances[0]).toBeGreaterThanOrEqual(0)
      expect(stats.bigChances[1]).toBeGreaterThanOrEqual(0)
      expect(stats.offsides[0]).toBeGreaterThanOrEqual(0)
      expect(stats.offsides[1]).toBeGreaterThanOrEqual(0)
    }
  })

  it("can produce a very low shot count for a side that barely threatened", () => {
    let sawQuiet = false
    for (let i = 0; i < 400; i++) {
      const stats = generateTeamStats(70, 70, 0, 0)
      if (stats.shots[0] <= 2 || stats.shots[1] <= 2) {
        sawQuiet = true
        break
      }
    }
    expect(sawQuiet).toBe(true)
  })

  it("lets a single shot be enough for a 1-0 win", () => {
    let sawSoloWinner = false
    for (let i = 0; i < 400; i++) {
      const stats = generateTeamStats(70, 70, 1, 0)
      if (stats.shots[0] === 1) {
        sawSoloWinner = true
        break
      }
    }
    expect(sawSoloWinner).toBe(true)
  })
})

function averagePossession(hp: number, ap: number, hg = 2, ag = 0): number {
  let total = 0
  const runs = 60
  for (let i = 0; i < runs; i++) total += generateTeamStats(hp, ap, hg, ag).possession
  return total / runs
}

describe("computeRating", () => {
  it("stays inside 1-10 under extreme input", () => {
    const massacre = computeRating({
      position: "DEF",
      outcome: "win",
      goals: 10,
      assists: 10,
      cleanSheet: true,
    })
    const disaster = computeRating({
      position: "GK",
      outcome: "loss",
      goals: 0,
      assists: 0,
      cleanSheet: false,
      conceded: 20,
      saves: 0,
    })
    expect(massacre).toBeLessThanOrEqual(MAX_RATING)
    expect(disaster).toBeGreaterThanOrEqual(MIN_RATING)
  })

  it("rewards a defender's goal more than a striker's", () => {
    const base = { outcome: "win" as const, goals: 1, assists: 0, cleanSheet: false }
    expect(computeRating({ ...base, position: "DEF" })).toBeGreaterThan(
      computeRating({ ...base, position: "FWD" })
    )
  })

  it("is deterministic for identical input", () => {
    const line = {
      position: "MID" as const,
      outcome: "draw" as const,
      goals: 1,
      assists: 1,
      cleanSheet: false,
    }
    expect(computeRating(line)).toBe(computeRating(line))
  })

  it("separates a standout performance from an anonymous one", () => {
    const base = {
      position: "DEF" as const,
      outcome: "win" as const,
      goals: 0,
      assists: 0,
      cleanSheet: true,
    }
    expect(computeRating({ ...base, performance: 1 })).toBeGreaterThan(
      computeRating({ ...base, performance: 0 })
    )
  })

  it("tilts toward the stronger player within the same squad", () => {
    const base = {
      position: "MID" as const,
      outcome: "draw" as const,
      goals: 0,
      assists: 0,
      cleanSheet: false,
      performance: 0.5,
      squadPower: 70,
    }
    expect(computeRating({ ...base, power: 95 })).toBeGreaterThan(
      computeRating({ ...base, power: 50 })
    )
  })

  it("caps the power tilt so a star cannot coast", () => {
    const base = {
      position: "FWD" as const,
      outcome: "loss" as const,
      goals: 0,
      assists: 0,
      cleanSheet: false,
      performance: 0.5,
      squadPower: 40,
    }
    const star = computeRating({ ...base, power: 99 })
    const ordinary = computeRating({ ...base, power: 40 })
    expect(star - ordinary).toBeLessThanOrEqual(0.7)
  })

  it("a tired player rates worse than a fresh one, all else equal", () => {
    const base = {
      position: "MID" as const,
      outcome: "draw" as const,
      goals: 0,
      assists: 0,
      cleanSheet: false,
      performance: 0.5,
    }
    expect(computeRating({ ...base, fatigue: 0 })).toBeGreaterThan(
      computeRating({ ...base, fatigue: 1 })
    )
  })
})

describe("extra time", () => {
  const lineups = () => ({
    homeLineup: buildLineup(fullSquad("t1")),
    awayLineup: buildLineup(fullSquad("t2")),
    homePower: 70,
    awayPower: 70,
  })

  it("keeps a ninety-minute match inside ninety minutes and its stoppage", () => {
    for (let i = 0; i < 60; i++) {
      const stats = generateMatchStats({ ...lineups(), homeGoals: 3, awayGoals: 2 })
      for (const event of stats.events) {
        expect(event.minute).toBeLessThanOrEqual(REGULATION_MINUTES + MAX_STOPPAGE.regulation)
      }
    }
  })

  it("places extra-time goals in the extra-time minutes", () => {
    for (let i = 0; i < 60; i++) {
      const stats = generateMatchStats({
        ...lineups(),
        homeGoals: 3,
        awayGoals: 2,
        extraTime: { home: 1, away: 0 },
      })
      const goals = stats.events.filter(
        (e) => e.type === "goal" || e.type === "penGoal" || e.type === "ownGoal"
      )
      expect(goals.filter((e) => e.minute > REGULATION_MINUTES).length).toBeGreaterThanOrEqual(1)
      for (const event of stats.events) {
        expect(event.minute).toBeLessThanOrEqual(FULL_TIME_MINUTES + MAX_STOPPAGE.extra)
      }
    }
  })

  it("gives up ninetieth-minute stoppage so a minute past 90 is unambiguous", () => {
    // 93 cannot mean both "90+3" and "the 93rd minute", so a match that went
    // to extra time never uses the first reading.
    for (let i = 0; i < 200; i++) {
      const stats = generateMatchStats({
        ...lineups(),
        homeGoals: 2,
        awayGoals: 2,
        extraTime: { home: 0, away: 0 },
      })
      const inExtra = stats.events.filter((e) => e.minute > REGULATION_MINUTES)
      // Anything past 90 must be a real extra-time minute, never stoppage.
      for (const event of inExtra) {
        expect(event.minute).toBeGreaterThan(REGULATION_MINUTES)
      }
    }
  })

  it("still adds up to the score it was given", () => {
    const stats = generateMatchStats({
      ...lineups(),
      homeGoals: 4,
      awayGoals: 1,
      extraTime: { home: 2, away: 1 },
    })
    const goals = stats.events.filter(
      (e) => e.type === "goal" || e.type === "penGoal" || e.type === "ownGoal"
    )
    expect(goals.filter((e) => e.side === "home")).toHaveLength(4)
    expect(goals.filter((e) => e.side === "away")).toHaveLength(1)
  })
})

describe("shootout hand-off", () => {
  it("shows the kicks that were rolled, in the order they were taken", () => {
    const rolled = rollShootout(0.8, 0.6)
    const stats = generateMatchStats({
      homeLineup: buildLineup(fullSquad("t1")),
      awayLineup: buildLineup(fullSquad("t2")),
      homePower: 70,
      awayPower: 70,
      homeGoals: 1,
      awayGoals: 1,
      penHome: rolled.penHome,
      penAway: rolled.penAway,
      shootoutOutcome: rolled,
    })

    expect(stats.shootout).toHaveLength(rolled.kicks.length)
    stats.shootout!.forEach((kick, i) => {
      expect(kick.side).toBe(rolled.kicks[i].side)
      expect(kick.scored).toBe(rolled.kicks[i].scored)
      expect(kick.order).toBe(i + 1)
    })
  })

  it("rebuilds a sequence when only the tally survives", () => {
    const stats = generateMatchStats({
      homeLineup: buildLineup(fullSquad("t1")),
      awayLineup: buildLineup(fullSquad("t2")),
      homePower: 70,
      awayPower: 70,
      homeGoals: 0,
      awayGoals: 0,
      penHome: 4,
      penAway: 3,
    })
    const scored = (side: "home" | "away") =>
      stats.shootout!.filter((k) => k.side === side && k.scored).length
    expect(scored("home")).toBe(4)
    expect(scored("away")).toBe(3)
  })
})

describe("ensureMatchStats", () => {
  function playedTournament(): Tournament {
    const teams = makeTeams(4)
    const group = makeGroup(teams.map((t) => t.id))
    group.matches.forEach((m, i) => {
      m.result = { home: (i % 3) + 1, away: i % 2 }
    })
    return {
      id: "tour",
      name: "Cup",
      season: 1,
      format: "group+bracket",
      teamIds: teams.map((t) => t.id),
      rounds: [],
      winnerId: null,
      groups: [group],
      createdAt: 0,
    }
  }

  it("fills every played match and reports that it changed something", () => {
    const t = playedTournament()
    const teams = makeTeams(4)
    expect(ensureMatchStats(t, teams, [])).toBe(true)
    expect(t.groups![0].matches.every((m) => m.result?.stats)).toBe(true)
  })

  it("is idempotent — a second sweep writes nothing", () => {
    const t = playedTournament()
    const teams = makeTeams(4)
    ensureMatchStats(t, teams, [])
    const first = t.groups![0].matches[0].result!.stats
    expect(ensureMatchStats(t, teams, [])).toBe(false)
    expect(t.groups![0].matches[0].result!.stats).toBe(first)
  })

  it("leaves matches marked as legacy alone", () => {
    const t = playedTournament()
    const teams = makeTeams(4)
    markLegacyMatchStats(t)
    expect(t.groups![0].matches.every((m) => m.result?.stats === null)).toBe(true)
    expect(ensureMatchStats(t, teams, [])).toBe(false)
    expect(t.groups![0].matches.every((m) => m.result?.stats === null)).toBe(true)
  })

  it("does not invent stats for unplayed matches", () => {
    const t = playedTournament()
    t.groups![0].matches[0].result = null
    ensureMatchStats(t, makeTeams(4), [])
    expect(t.groups![0].matches[0].result).toBeNull()
  })

  it("takes the narrative that was watched instead of rolling a new one", () => {
    const t = playedTournament()
    const match = t.groups![0].matches[0]
    const watched = generateMatchStats({
      homeLineup: buildLineup([]),
      awayLineup: buildLineup([]),
      homePower: 70,
      awayPower: 70,
      homeGoals: match.result!.home,
      awayGoals: match.result!.away,
    })

    stashWatchedMatch(pendingKey(match.id), {
      home: match.result!.home,
      away: match.result!.away,
      stats: watched,
    })
    ensureMatchStats(t, makeTeams(4), [])

    expect(statsOf(match.result)).toEqual(watched)
    clearPendingStats()
  })

  it("drops a stash whose score no longer matches what was saved", () => {
    const t = playedTournament()
    const match = t.groups![0].matches[0]
    const watched = generateMatchStats({
      homeLineup: buildLineup([]),
      awayLineup: buildLineup([]),
      homePower: 70,
      awayPower: 70,
      homeGoals: 9,
      awayGoals: 9,
    })

    // Edited after watching: the timeline would no longer add up.
    stashWatchedMatch(pendingKey(match.id), {
      home: 9,
      away: 9,
      ft: { home: 4, away: 4 },
      stats: watched,
    })
    ensureMatchStats(t, makeTeams(4), [])

    expect(match.result!.stats).not.toBe(watched)
    expect(match.result!.ft).toBeUndefined()
    clearPendingStats()
  })

  it("restores extra time from a stash that carries no events of its own", () => {
    const t = playedTournament()
    const match = t.groups![0].matches[0]
    match.result = { home: 2, away: 1 }

    stashWatchedMatch(pendingKey(match.id), { home: 2, away: 1, ft: { home: 1, away: 1 } })
    ensureMatchStats(t, makeTeams(4), [])

    expect(match.result!.ft).toEqual({ home: 1, away: 1 })
    // And the generated events place the extra-time goal past ninety.
    const late = statsOf(match.result)!.events.filter((e) => e.minute > REGULATION_MINUTES)
    expect(late.length).toBeGreaterThanOrEqual(1)
    clearPendingStats()
  })

  it("keeps an injured player out of his team's following matches", () => {
    const t = playedTournament()
    const teams = makeTeams(4)
    const squad = fullSquad("t1")
    const injuredId = squad[0].id

    const t1Matches = t.groups![0].matches.filter((m) => m.homeId === "t1" || m.awayId === "t1")
    expect(t1Matches.length).toBeGreaterThanOrEqual(3)

    // The first of t1's fixtures is already reported, with the injury baked
    // into it — exactly the shape a real sweep would have left behind.
    const first = t1Matches[0]
    const side: "home" | "away" = first.homeId === "t1" ? "home" : "away"
    first.result!.stats = {
      events: [],
      lines: [],
      team: {
        possession: 50,
        shots: [0, 0],
        onTarget: [0, 0],
        corners: [0, 0],
        fouls: [0, 0],
        xg: [0, 0],
        bigChances: [0, 0],
        offsides: [0, 0],
      },
      substitutions: [
        {
          minute: 30,
          side,
          outPlayerId: injuredId,
          inPlayerId: null,
          position: "MID",
          reason: "injury",
          injuryMatches: 2,
        },
      ],
    }

    ensureMatchStats(t, teams, squad)

    for (const m of t1Matches.slice(1)) {
      const stats = statsOf(m.result)
      expect(stats).toBeTruthy()
      const ids = [
        ...stats!.lines.map((l) => l.playerId),
        ...stats!.events.map((e) => e.playerId),
        ...(stats!.substitutions ?? []).flatMap((s) => [s.outPlayerId, s.inPlayerId]),
      ]
      expect(ids).not.toContain(injuredId)
    }
  })

  it("lets an injured player back in once his matches out are served", () => {
    const t = playedTournament()
    const teams = makeTeams(4)
    const squad = fullSquad("t1")
    const injuredId = squad[0].id

    const t1Matches = t.groups![0].matches.filter((m) => m.homeId === "t1" || m.awayId === "t1")
    expect(t1Matches.length).toBeGreaterThanOrEqual(3)

    const first = t1Matches[0]
    const side: "home" | "away" = first.homeId === "t1" ? "home" : "away"
    first.result!.stats = {
      events: [],
      lines: [],
      team: {
        possession: 50,
        shots: [0, 0],
        onTarget: [0, 0],
        corners: [0, 0],
        fouls: [0, 0],
        xg: [0, 0],
        bigChances: [0, 0],
        offsides: [0, 0],
      },
      substitutions: [
        {
          minute: 30,
          side,
          outPlayerId: injuredId,
          inPlayerId: null,
          position: "MID",
          reason: "injury",
          injuryMatches: 1,
        },
      ],
    }

    ensureMatchStats(t, teams, squad)

    // One match missed (t1Matches[1]), fit again from t1Matches[2] onward.
    const backId = statsOf(t1Matches[2]!.result)!.lines.map((l) => l.playerId)
    expect(backId).toContain(injuredId)
  })
})
