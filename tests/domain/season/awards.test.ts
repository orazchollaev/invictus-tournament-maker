// tests/domain/season/awards.test.ts
import { describe, expect, it } from "vitest"
import type { MatchResult, PlayerMatchLine, Tournament } from "@/domain/types/tournament"
import type { PlayerPosition } from "@/domain/types/player"
import { computeAwards } from "@/domain/season/awards"
import { createLeague } from "@/domain/formats/tournament"
import { makeTeams } from "@tests/domain/helpers"

function line(over: Partial<PlayerMatchLine>): PlayerMatchLine {
  return {
    playerId: "p",
    side: "home",
    position: "MID",
    goals: 0,
    assists: 0,
    yellow: 0,
    red: 0,
    rating: 6,
    ...over,
  }
}

/** A full XI per side, rated by `rating(side, position, i)`. */
function squads(rating: (side: "home" | "away", pos: PlayerPosition, i: number) => number) {
  const shape: [PlayerPosition, number][] = [
    ["GK", 1],
    ["DEF", 4],
    ["MID", 3],
    ["FWD", 3],
  ]
  return (homeId: string, awayId: string) =>
    (["home", "away"] as const).flatMap((side) =>
      shape.flatMap(([position, n]) =>
        Array.from({ length: n }, (_, i) =>
          line({
            playerId: `${side === "home" ? homeId : awayId}-${position}${i}`,
            side,
            position,
            rating: rating(side, position, i),
          })
        )
      )
    )
}

function league(): Tournament {
  return createLeague("L", makeTeams(4))
}

function play(
  t: Tournament,
  score: (homeId: string, awayId: string) => [number, number],
  extra: (homeId: string, awayId: string, r: MatchResult) => void = () => {}
) {
  for (const md of t.league!.matchdays)
    for (const m of md.matches) {
      const [home, away] = score(m.homeId, m.awayId)
      m.result = { home, away }
      extra(m.homeId, m.awayId, m.result)
    }
}

describe("computeAwards", () => {
  it("names nothing before a ball is kicked", () => {
    const awards = computeAwards(league())
    expect(awards.bestAttack).toBeUndefined()
    expect(awards.teamOfTournament).toBeUndefined()
  })

  it("picks best attack, best defence and the biggest win from the results", () => {
    const t = league()
    // t1 beats everyone 4-0 except t2 (5-1); everyone else draws 1-1.
    play(t, (h, a) => {
      if (h === "t1" || a === "t1") {
        const big = h === "t2" || a === "t2" ? [5, 1] : [4, 0]
        return h === "t1" ? (big as [number, number]) : [big[1], big[0]]
      }
      return [1, 1]
    })
    const awards = computeAwards(t)
    expect(awards.bestAttack).toMatchObject({ teamId: "t1", value: 13 })
    expect(awards.bestDefence?.teamId).toBe("t1")
    expect(awards.biggestWin).toMatchObject({ winnerId: "t1", winnerGoals: 5, loserGoals: 1 })
    // No reports and no cards: no fair-play award to give.
    expect(awards.fairPlay).toBeUndefined()
    expect(awards.topScorer).toBeUndefined()
  })

  it("gives fair play to the side with the fewest card points per match", () => {
    const t = league()
    play(
      t,
      () => [1, 0],
      (h, a, r) => {
        r.stats = {
          events: [],
          team: {} as never,
          lines: [
            line({ playerId: `${h}-x`, side: "home", yellow: h === "t3" ? 0 : 1 }),
            line({ playerId: `${a}-x`, side: "away", yellow: a === "t3" ? 0 : 1 }),
          ],
        }
      }
    )
    expect(computeAwards(t).fairPlay).toMatchObject({ teamId: "t3", yellow: 0, red: 0 })
  })

  it("crowns the top scorer, best player and keeper and fills a 4-3-3", () => {
    const t = league()
    const xi = squads(
      (side, pos, i) => (side === "home" ? 7 : 6) + (pos === "FWD" ? 0.5 : 0) - i * 0.1
    )
    play(
      t,
      () => [2, 0],
      (h, a, r) => {
        const lines = xi(h, a)
        // The home number nine scores both, and every home keeper keeps a clean sheet.
        lines.find((l) => l.playerId === `${h}-FWD0`)!.goals = 2
        lines.find((l) => l.playerId === `${h}-GK0`)!.cleanSheet = true
        r.stats = { events: [], team: {} as never, lines }
      }
    )
    const awards = computeAwards(t)
    expect(awards.topScorer?.value).toBeGreaterThanOrEqual(2)
    expect(awards.bestPlayer?.position).toBe("FWD")
    expect(awards.goldenGlove?.position).toBe("GK")
    const tot = awards.teamOfTournament!
    expect(tot).toHaveLength(11)
    expect(tot.filter((s) => s.position === "GK")).toHaveLength(1)
    expect(tot.filter((s) => s.position === "DEF")).toHaveLength(4)
    expect(tot.filter((s) => s.position === "MID")).toHaveLength(3)
    expect(tot.filter((s) => s.position === "FWD")).toHaveLength(3)
    // Each line holds its best-rated players.
    const fwd = tot.filter((s) => s.position === "FWD").map((s) => s.rating)
    expect(fwd).toEqual([...fwd].sort((a, b) => b - a))
    expect(new Set(tot.map((s) => s.playerId)).size).toBe(11)
  })
})
