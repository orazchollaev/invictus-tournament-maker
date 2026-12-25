import { describe, expect, it } from "vitest"
import type { Tournament } from "@/domain/types/tournament"
import { groupQualifiers, leagueQualifiers } from "@/pages/tournament/utils/playoffQualifiers"

const row = (teamId: string, pts: number, gd = 0, gf = 0) => ({ teamId, pts, gd, gf })

describe("groupQualifiers", () => {
  const t = {
    qualifiersPerGroup: 1,
    wildcardCount: 1,
    groups: [
      { name: "Group A", standings: [row("a1", 9), row("a2", 4, 1), row("a3", 1)] },
      { name: "Group B", standings: [row("b1", 7), row("b2", 4, 3), row("b3", 2)] },
    ],
  } as unknown as Tournament

  it("lists every group's automatic places, then the best of the next-placed teams", () => {
    expect(groupQualifiers(t)).toEqual([
      { teamId: "a1", rank: 1, groupName: "Group A" },
      { teamId: "b1", rank: 1, groupName: "Group B" },
      { teamId: "b2", rank: 2, groupName: "Group B", wildcard: true },
    ])
  })

  it("has no wildcards when the tournament takes none", () => {
    expect(groupQualifiers({ ...t, wildcardCount: 0 }).map((q) => q.teamId)).toEqual(["a1", "b1"])
  })
})

describe("leagueQualifiers", () => {
  const standings = [row("x", 9), row("y", 6), row("z", 3)]
  const playoff = { enabled: true, qualifierCount: 2, seedMode: "seeded", started: false }

  it("takes the top of the table", () => {
    const t = { format: "league", league: { standings }, leaguePlayoff: playoff }
    expect(leagueQualifiers(t as unknown as Tournament)).toEqual([
      { teamId: "x", rank: 1 },
      { teamId: "y", rank: 2 },
    ])
  })

  it("is empty when the tournament has no play-off", () => {
    expect(leagueQualifiers({ format: "league", league: { standings } } as never)).toEqual([])
  })
})
