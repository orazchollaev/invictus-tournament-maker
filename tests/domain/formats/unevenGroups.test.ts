// tests/domain/formats/unevenGroups.test.ts
//
// Ranking across groups of different sizes (best thirds, wildcards): results
// against the bottom team of a larger group are discarded, so a team from a
// five-team group is not ahead just for having played one more match.
import { describe, expect, it } from "vitest"
import type { Group, GroupMatch } from "@/domain/types/tournament"
import {
  comparableRecords,
  rankTeamsByStanding,
  recalcStandings,
  selectWildcards,
} from "@/domain/formats/groups"
import { groupQualifierIds } from "@/domain/phases/qualifiers"
import { createPhase } from "@/domain/phases/phaseFactory"
import { makeStandingRows } from "@tests/domain/helpers"

let mid = 0
const m = (homeId: string, awayId: string, home: number, away: number): GroupMatch => ({
  id: `m${mid++}`,
  homeId,
  awayId,
  result: { home, away },
})

/**
 * Group A, five teams: a1 > a2 > a3 > a4 > a5. a3 wins only against a5
 * (3-0) and draws a4: 4 points, but 1 point once the a5 result is dropped.
 * Group B, four teams: b3 draws b2 and b4 and loses to b1: 2 points.
 */
function groups(): Group[] {
  const a: Group = {
    name: "Group A",
    teamIds: ["a1", "a2", "a3", "a4", "a5"],
    matches: [
      m("a1", "a2", 1, 0),
      m("a1", "a3", 2, 0),
      m("a1", "a4", 2, 0),
      m("a1", "a5", 2, 0),
      m("a2", "a3", 1, 0),
      m("a2", "a4", 1, 0),
      m("a2", "a5", 1, 0),
      m("a3", "a4", 0, 0),
      m("a3", "a5", 3, 0),
      m("a4", "a5", 1, 0),
    ],
    standings: [],
  }
  const b: Group = {
    name: "Group B",
    teamIds: ["b1", "b2", "b3", "b4"],
    matches: [
      m("b1", "b2", 1, 0),
      m("b1", "b3", 1, 0),
      m("b1", "b4", 1, 0),
      m("b2", "b3", 0, 0),
      m("b2", "b4", 1, 0),
      m("b3", "b4", 1, 1),
    ],
    standings: [],
  }
  for (const g of [a, b]) {
    g.standings = makeStandingRows(g.teamIds)
    recalcStandings(g, undefined, 3, 1, 0)
  }
  return [a, b]
}

describe("comparableRecords", () => {
  it("drops results against the extra bottom team of a larger group", () => {
    const gs = groups()
    expect(gs[0].standings[2].teamId).toBe("a3")
    expect(gs[0].standings[2].pts).toBe(4)
    const rec = comparableRecords(gs).get("a3")!
    expect(rec).toEqual({ pts: 1, gd: -3, gf: 0 })
  })

  it("leaves equal groups untouched", () => {
    const [, b] = groups()
    const rec = comparableRecords([b, { ...b, name: "C" }]).get("b3")!
    const row = b.standings.find((s) => s.teamId === "b3")!
    expect(rec).toEqual({ pts: row.pts, gd: row.gd, gf: row.gf })
  })
})

describe("best third across uneven groups", () => {
  it("picks the third with the better like-for-like record", () => {
    const gs = groups()
    const teams = ["a1", "a2", "a3", "a4", "a5", "b1", "b2", "b3", "b4"].map((id) => ({
      id,
      name: id,
      color: "#000000",
      power: 50,
    }))
    // Raw points would pick a3 (4) over b3 (2); like-for-like it is 1 v 2.
    const best = selectWildcards(gs, 2, 1, teams)
    expect(best.map((w) => w.team.id)).toEqual(["b3"])
    const ranked = rankTeamsByStanding(
      gs,
      teams.filter((t) => t.id === "a3" || t.id === "b3")
    )
    expect(ranked.map((t) => t.id)).toEqual(["b3", "a3"])
  })

  it("applies to a custom group phase's wildcards", () => {
    const phase = createPhase("group", { name: "G" })
    if (phase.config.kind !== "group") throw new Error("kind")
    phase.config.group.groupCount = 2
    phase.config.group.qualifiersPerGroup = 2
    phase.config.group.wildcardCount = 1
    phase.groups = groups()
    phase.status = "done"
    const ids = groupQualifierIds(phase)
    expect(ids).toContain("b3")
    expect(ids).not.toContain("a3")
  })
})
