import { describe, expect, it } from "vitest"
import { groupByFinish, resultScore } from "@/pages/tournament/utils/participants/formatters"
import {
  EMPTY_STATS,
  NO_FINISH,
  type ParticipantRow,
} from "@/pages/tournament/utils/participants/types"

const row = (id: string, finish: Partial<ParticipantRow>): ParticipantRow => ({
  ...NO_FINISH,
  team: { id, name: id, color: "#000000", power: 50 },
  groupName: null,
  stats: EMPTY_STATS,
  ...finish,
})
const t = (key: string, params?: Record<string, unknown>) =>
  [key, ...Object.values(params ?? {})].join(" ")
const shape = (rows: ParticipantRow[]) =>
  groupByFinish(rows, t, "en").map((b) => [b.label, b.rows.map((r) => r.team.id)])

describe("groupByFinish", () => {
  it("puts teams that went out together in one block and sets the ones still in apart", () => {
    expect(
      shape([
        row("c", { eliminatedRound: "Cup", eliminatedRoundIdx: 0 }),
        row("d", { eliminatedRound: "Cup", eliminatedRoundIdx: 0 }),
        row("e", {}),
      ])
    ).toEqual([
      ["participants.eliminated Cup", ["c", "d"]],
      ["participants.stillIn", ["e"]],
    ])
  })

  it("names the podium, and nobody as still in once there is a champion", () => {
    expect(
      shape([row("a", { isWinner: true }), row("b", { isSecondPlace: true }), row("c", {})])
    ).toEqual([
      ["tournament.champion", ["a"]],
      ["participants.place 2nd", ["b"]],
      ["", ["c"]],
    ])
  })

  it("puts every group's losers in one block, and names nobody before the first exit", () => {
    expect(
      shape([
        row("a", { groupName: "Group A", eliminatedRound: "Group A", eliminatedRoundIdx: 0 }),
        row("b", { groupName: "Group B", eliminatedRound: "Group B", eliminatedRoundIdx: 0 }),
      ])
    ).toEqual([["participants.eliminated tournament.tabs.groups", ["a", "b"]]])
    expect(shape([row("a", {}), row("b", {})])).toEqual([["", ["a", "b"]]])
  })

  it("keeps a table together, its champion included, one block per division", () => {
    expect(
      shape([
        row("a", { isWinner: true, leaguePosition: 1, tierLabel: "One", posInTier: 1 }),
        row("b", { leaguePosition: 2, tierLabel: "One", posInTier: 2 }),
        row("c", { leaguePosition: 3, tierLabel: "Two", posInTier: 1 }),
      ])
    ).toEqual([
      ["One", ["a", "b"]],
      ["Two", ["c"]],
    ])
  })
})

describe("resultScore", () => {
  it("ranks teams still playing behind the podium and ahead of every team that is out", () => {
    const order = [
      row("gold", { isWinner: true }),
      row("playing", {}),
      row("semi", { eliminatedRound: "Semi", eliminatedRoundIdx: 1001 }),
      row("quarter", { eliminatedRound: "Quarter", eliminatedRoundIdx: 1000 }),
      row("group", { eliminatedRound: "Group A" }),
    ].map(resultScore)
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(new Set(order).size).toBe(order.length)
  })
})
