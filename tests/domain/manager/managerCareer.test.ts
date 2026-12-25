import { describe, expect, it } from "vitest"
import type { Match, Tournament } from "@/domain/types/tournament"
import {
  careerTotals,
  managerCareer,
  managerHighlights,
  managerSeason,
} from "@/domain/manager/managerCareer"

const ME = "me"

/** A finished bracket season: each score is the managed side's, home and away by turns. */
function season(n: number, scores: [number, number][], extra: Partial<Tournament> = {}) {
  const rounds = scores.map(([gf, ga], i) => {
    const home = i % 2 === 0
    const match = {
      id: `m${n}-${i}`,
      homeId: home ? ME : `opp${i}`,
      awayId: home ? `opp${i}` : ME,
      result: home ? { home: gf, away: ga } : { home: ga, away: gf },
    } as Match
    return { id: `r${i}`, name: `Round ${i + 1}`, matches: [match] }
  })
  return {
    id: `s${n}`,
    name: "Cup",
    season: n,
    format: "bracket",
    teamIds: [ME],
    rounds,
    winnerId: null,
    manager: { teamId: ME, formation: "4-4-2", style: "balanced", startedAt: 0 },
    createdAt: 0,
    ...extra,
  } as unknown as Tournament
}

describe("managerSeason", () => {
  it("counts the managed side's matches from its own side of the score", () => {
    const s = managerSeason(
      season(1, [
        [3, 1],
        [0, 2],
        [1, 1],
      ])
    )
    expect(s).toMatchObject({ played: 3, won: 1, drawn: 1, lost: 1, gf: 4, ga: 4 })
  })

  it("is null for a season nobody managed", () => {
    expect(managerSeason(season(1, [[1, 0]], { manager: undefined }))).toBeNull()
  })
})

describe("managerCareer", () => {
  const first = season(1, [[2, 0]], { winnerId: ME })
  const second = season(2, [[0, 1]])
  const upcoming = season(3, [])
  const other = season(1, [[5, 0]], { id: "x", name: "League" })

  it("lists one competition's played seasons, newest first", () => {
    const career = managerCareer([first, other, second, upcoming], "Cup")
    expect(career.map((s) => s.season)).toEqual([2, 1])
  })

  it("adds the seasons up", () => {
    const totals = careerTotals(managerCareer([first, second], "Cup"))
    expect(totals).toMatchObject({ played: 2, won: 1, lost: 1, gf: 2, ga: 1, titles: 1 })
  })
})

describe("managerHighlights", () => {
  it("picks the widest win, and the higher-scoring one between equals", () => {
    const { biggestWin } = managerHighlights(
      season(1, [
        [2, 0],
        [4, 2],
        [1, 0],
      ])
    )
    expect(biggestWin).toEqual({ opponentId: "opp1", gf: 4, ga: 2 })
  })

  it("has none in a winless season", () => {
    expect(managerHighlights(season(1, [[0, 0]]))).toEqual({ biggestWin: null, topScorer: null })
  })
})
