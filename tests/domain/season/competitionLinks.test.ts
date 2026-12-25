// tests/domain/season/competitionLinks.test.ts
//
// Linked competitions: a finished season ranked best first, the latest
// finished season chosen as the source, and next season's field built from
// this one's minus last time's link entrants plus the new ones.
import { describe, expect, it } from "vitest"
import { createTournament, createLeague } from "@/domain/formats/tournament"
import { simulateKnockoutAll } from "@/domain/formats/knockoutOps"
import { getWinnerId } from "@/domain/formats/bracket"
import {
  applyLinkedEntrants,
  finalRanking,
  latestFinishedSeason,
  linkedEntrants,
  linkIntakes,
  nextSeasonField,
  normalizeLinks,
} from "@/domain/season/competitionLinks"
import { makeTeams, playLeagueByPower } from "@tests/domain/helpers"

function finishedLeague(name: string, season: number) {
  const teams = makeTeams(6)
  const t = createLeague(name, teams, season)
  playLeagueByPower(t, teams)
  t.winnerId = t.league!.standings[0].teamId
  return t
}

describe("finalRanking", () => {
  it("follows the league table", () => {
    const t = finishedLeague("L", 1)
    expect(finalRanking(t)).toEqual(t.league!.standings.map((s) => s.teamId))
  })

  it("puts the champion and finalist first in a bracket", () => {
    const teams = makeTeams(8)
    const t = createTournament("Cup", teams)
    simulateKnockoutAll(t, teams)
    const final = t.rounds[t.rounds.length - 1].matches[0]
    t.winnerId = getWinnerId(final)
    const ranking = finalRanking(t)
    expect(ranking[0]).toBe(t.winnerId)
    expect([final.homeId, final.awayId]).toContain(ranking[1])
    expect(new Set(ranking).size).toBe(8)
  })
})

describe("linkedEntrants", () => {
  it("takes the range from the latest finished season", () => {
    const old = finishedLeague("L", 1)
    const latest = finishedLeague("L", 2)
    const running = createLeague("L", makeTeams(6), 3)
    expect(latestFinishedSeason("L", [old, latest, running])).toBe(latest)
    const ids = linkedEntrants(
      [{ id: "a", source: "L", fromRank: 1, toRank: 2 }],
      [old, latest, running]
    )
    expect(ids).toEqual(finalRanking(latest).slice(0, 2))
  })

  it("skips a source with no finished season", () => {
    const running = createLeague("L", makeTeams(4), 1)
    expect(linkedEntrants([{ id: "a", source: "L", fromRank: 1, toRank: 2 }], [running])).toEqual(
      []
    )
  })
})

describe("applyLinkedEntrants", () => {
  it("drops last season's link entrants and adds the new ones once", () => {
    expect(applyLinkedEntrants(["a", "b", "x"], ["x"], ["y", "a"])).toEqual(["a", "b", "y"])
  })
})

describe("linkIntakes", () => {
  it("groups by source and flags a newer season still running", () => {
    const finished = finishedLeague("L", 1)
    const running = createLeague("L", makeTeams(6), 2)
    const intakes = linkIntakes(
      [
        { id: "a", source: "L", fromRank: 1, toRank: 1 },
        { id: "b", source: "L", fromRank: 2, toRank: 3 },
      ],
      [finished, running]
    )
    expect(intakes).toEqual([
      {
        source: "L",
        season: 1,
        teamIds: finalRanking(finished).slice(0, 3),
        unfinishedSeason: 2,
      },
    ])
  })
})

describe("nextSeasonField", () => {
  it("applies the links to this season's field", () => {
    const source = finishedLeague("L", 1)
    const cupTeams = makeTeams(4).map((tm) => ({ ...tm, id: `c${tm.id}` }))
    const cup = createTournament("Cup", cupTeams)
    cup.links = [{ id: "a", source: "L", fromRank: 1, toRank: 2 }]
    const top2 = finalRanking(source).slice(0, 2)
    expect(nextSeasonField(cup, [source, cup])).toEqual([...cup.teamIds, ...top2])
  })

  it("is this season's field when there are no links", () => {
    const cup = createTournament("Cup", makeTeams(4))
    expect(nextSeasonField(cup, [cup])).toEqual(cup.teamIds)
  })
})

describe("normalizeLinks", () => {
  it("orders ranges and drops broken links", () => {
    expect(
      normalizeLinks([
        { id: "1", source: "L", fromRank: 4, toRank: 1 },
        { id: "2", source: "", fromRank: 1, toRank: 2 },
        { id: "3", source: "L", fromRank: "x", toRank: 2 },
      ])
    ).toEqual([{ id: "1", source: "L", fromRank: 1, toRank: 4 }])
  })
})
