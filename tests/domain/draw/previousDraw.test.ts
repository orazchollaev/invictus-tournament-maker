import { describe, expect, it } from "vitest"
import { createCustomTournament, createPhase, createTournament } from "@/domain"
import type { Tournament } from "@/domain/types/tournament"
import { makeTeams } from "@tests/domain/helpers"
import { previousDrawOrder } from "@/domain/draw/previousDraw"

const pairs = (t: Pick<Tournament, "rounds">) =>
  t.rounds[0].matches.map((m) => [m.homeId, m.awayId])

describe("previousDrawOrder", () => {
  it.each([
    ["a full bracket", 8, false],
    ["a seeded bracket", 16, true],
    ["a bracket with byes", 6, false],
    ["a seeded bracket with byes", 11, true],
  ])("draws %s again as it was", (_, count, seeded) => {
    const teams = makeTeams(count)
    const first = createTournament("Cup", teams, { seeded })
    const byId = new Map(teams.map((tm) => [tm.id, tm]))
    const order = previousDrawOrder(first).map((id) => byId.get(id)!)
    expect(pairs(createTournament("Cup", teams, { season: 2, orderedTeams: order }))).toEqual(
      pairs(first)
    )
  })

  it("draws the groups again as they were", () => {
    const teams = makeTeams(14)
    const first = createTournament("Cup", teams, { seeded: true, groupCount: 4 })
    const byId = new Map(teams.map((tm) => [tm.id, tm]))
    const order = previousDrawOrder(first).map((id) => byId.get(id)!)
    const again = createTournament("Cup", teams, { season: 2, orderedTeams: order, groupCount: 4 })
    expect(again.groups!.map((g) => g.teamIds)).toEqual(first.groups!.map((g) => g.teamIds))
  })

  it("draws a custom format's opening knockout again as it was", () => {
    const teams = makeTeams(10)
    const phases = () => [createPhase("knockout", { name: "Cup", teamCount: 10, isFinal: true })]
    const first = createCustomTournament("Custom", teams, { phases: phases(), phaseEdges: [] })!
    const again = createCustomTournament("Custom", teams, {
      phases: phases(),
      phaseEdges: [],
      entryOrderedIds: previousDrawOrder(first),
    })!
    expect(pairs({ rounds: again.phases![0].rounds! })).toEqual(
      pairs({ rounds: first.phases![0].rounds! })
    )
  })

  it("is the plain field for a league, which has no draw", () => {
    const t = { format: "league", teamIds: ["a", "b"], rounds: [] } as unknown as Tournament
    expect(previousDrawOrder(t)).toEqual(["a", "b"])
  })
})
