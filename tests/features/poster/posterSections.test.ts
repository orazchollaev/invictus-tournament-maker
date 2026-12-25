import { describe, expect, it } from "vitest"
import type { GroupStanding, Match, Tournament, TournamentPhase } from "@/domain/types/tournament"
import {
  buildPosterSections,
  POSTER_MAX_MATCHES,
  type PosterLabels,
} from "@/features/poster/utils/posterSections"

const LABELS: PosterLabels = {
  groups: "Groups",
  league: "League",
  swiss: "League Phase",
  bracket: "Bracket",
  playoff: "Playoff",
  thirdPlace: "3rd Place",
}

function row(teamId: string, pts: number): GroupStanding {
  return { teamId, played: 3, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, pts }
}

function base(over: Partial<Tournament> = {}): Tournament {
  return {
    id: "t",
    name: "Cup",
    season: 1,
    format: "bracket",
    teamIds: [],
    rounds: [],
    winnerId: null,
    createdAt: 0,
    ...over,
  }
}

const final: Match = {
  id: "f",
  homeId: "a",
  awayId: "b",
  result: { home: 1, away: 1, penHome: 4, penAway: 3 },
}

describe("buildPosterSections", () => {
  it("lists a knockout's rounds, skipping byes", () => {
    const sections = buildPosterSections(
      base({
        rounds: [
          {
            name: "Semi-Finals",
            matches: [
              { id: "s1", homeId: "a", awayId: null, result: null },
              { id: "s2", homeId: "b", awayId: "c", result: { home: 0, away: 2 } },
            ],
          },
          { name: "Final", matches: [final] },
        ],
      }),
      LABELS
    )
    expect(sections).toHaveLength(1)
    const [section] = sections
    expect(section.kind).toBe("rounds")
    if (section.kind !== "rounds") return
    expect(section.title).toBe("Bracket")
    expect(section.rounds.map((r) => r.matches.length)).toEqual([1, 1])
    expect(section.rounds[0].matches[0].winnerId).toBe("c")
    expect(section.rounds[1].matches[0].pens).toEqual({ home: 4, away: 3 })
    expect(section.rounds[1].matches[0].winnerId).toBe("a")
  })

  it("reads a two-legged tie left to right, leg 2 flipped back and pens included", () => {
    const tie: Match = {
      id: "x",
      homeId: "a",
      awayId: "b",
      result: { home: 2, away: 1 },
      // Played at b's ground: b scored 1 at home, a scored 0 away; b won the shootout.
      leg2Result: { home: 1, away: 0, penHome: 5, penAway: 4 },
    }
    const [section] = buildPosterSections(
      base({ rounds: [{ name: "Final", matches: [tie] }] }),
      LABELS
    )
    if (section.kind !== "rounds") throw new Error("expected rounds")
    const m = section.rounds[0].matches[0]
    expect(m.legs).toEqual([
      { home: 2, away: 1 },
      { home: 0, away: 1 },
    ])
    expect(m.pens).toEqual({ home: 4, away: 5 })
    expect(m.winnerId).toBe("b")
  })

  it("puts the third-place match just before the final", () => {
    const [section] = buildPosterSections(
      base({
        rounds: [
          {
            name: "Semi-Finals",
            matches: [{ id: "s", homeId: "a", awayId: "c", result: null }],
          },
          { name: "Final", matches: [final] },
        ],
        thirdPlaceMatch: { id: "3", homeId: "c", awayId: "d", result: null },
      }),
      LABELS
    )
    if (section.kind !== "rounds") throw new Error("expected rounds")
    expect(section.rounds.map((r) => r.name)).toEqual(["Semi-Finals", "3rd Place", "Final"])
  })

  it("drops the earliest rounds of a huge bracket, never the final", () => {
    const tie = (i: number): Match => ({
      id: `m${i}`,
      homeId: `h${i}`,
      awayId: `a${i}`,
      result: null,
    })
    const round = (name: string, n: number) => ({
      name,
      matches: Array.from({ length: n }, (_, i) => tie(i)),
    })
    const [section] = buildPosterSections(
      base({
        rounds: [
          round("Round of 128", 64),
          round("Round of 64", 32),
          round("Round of 32", 16),
          round("Round of 16", 8),
          round("Quarter-Finals", 4),
          round("Semi-Finals", 2),
          round("Final", 1),
        ],
      }),
      LABELS
    )
    if (section.kind !== "rounds") throw new Error("expected rounds")
    const total = section.rounds.reduce((n, r) => n + r.matches.length, 0)
    expect(total).toBeLessThanOrEqual(POSTER_MAX_MATCHES)
    expect(section.rounds[0].name).toBe("Round of 32")
    expect(section.rounds.at(-1)?.name).toBe("Final")
  })

  it("shows groups, then the bracket", () => {
    const sections = buildPosterSections(
      base({
        format: "group+bracket",
        groups: [{ name: "Group A", teamIds: ["a", "b"], matches: [], standings: [row("a", 3)] }],
        rounds: [{ name: "Final", matches: [final] }],
      }),
      LABELS
    )
    expect(sections.map((s) => [s.kind, s.title])).toEqual([
      ["groups", "Groups"],
      ["rounds", "Bracket"],
    ])
  })

  it("calls a league's knockout its play-off, and a Swiss table the league phase", () => {
    const league = { matchdays: [], standings: [row("a", 9)], legMode: "single" as const }
    expect(
      buildPosterSections(
        base({ format: "league", league, rounds: [{ name: "Final", matches: [final] }] }),
        LABELS
      ).map((s) => s.title)
    ).toEqual(["League", "Playoff"])
    expect(buildPosterSections(base({ format: "swiss", league }), LABELS)[0].title).toBe(
      "League Phase"
    )
  })

  it("gives every tier of a multi-tier league its own table", () => {
    const tier = (name: string) => ({
      name,
      teamIds: [],
      league: { matchdays: [], standings: [row("a", 1)], legMode: "single" as const },
    })
    const sections = buildPosterSections(
      base({ format: "league", tiers: [tier("Division 1"), tier("Division 2")] }),
      LABELS
    )
    expect(sections.map((s) => s.title)).toEqual(["Division 1", "Division 2"])
  })

  it("walks a custom tournament's started phases in graph order, titled by phase", () => {
    const phase = (id: string, name: string, over: Partial<TournamentPhase>): TournamentPhase => ({
      id,
      name,
      kind: "knockout",
      pos: { x: 0, y: 0 },
      config: {
        kind: "knockout",
        knockout: {
          seedMode: "seeded",
          hasThirdPlace: false,
          knockoutLegMode: "single",
          roundLegModes: {},
          finalLegMode: "single",
          thirdPlaceLegMode: "single",
        },
      },
      teamIds: [],
      status: "done",
      ...over,
    })
    const sections = buildPosterSections(
      base({
        format: "custom",
        // Stored cup-first; the edge says the groups come first.
        phases: [
          phase("cup", "Cup", { rounds: [{ name: "Final", matches: [final] }] }),
          phase("grp", "Group Stage", {
            kind: "group",
            groups: [{ name: "Group A", teamIds: [], matches: [], standings: [row("a", 3)] }],
          }),
          phase("later", "Later", { status: "pending" }),
        ],
        phaseEdges: [{ id: "e", fromPhaseId: "grp", toPhaseId: "cup", fromRank: 1, toRank: 2 }],
      }),
      LABELS
    )
    expect(sections.map((s) => [s.kind, s.title])).toEqual([
      ["groups", "Group Stage"],
      ["rounds", "Cup"],
    ])
  })
})
