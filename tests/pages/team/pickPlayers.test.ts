import { describe, expect, it } from "vitest"
import { pickablePlayers, type PickFilter } from "@/pages/team/utils/pickPlayers"
import { FREE_AGENT, type Player } from "@/domain/types/player"

const player = (id: string, teamId: string, power: number, position: Player["position"] = "MID") =>
  ({ id, teamId, name: `Player ${id}`, position, power }) as Player

const roster = [
  player("a", FREE_AGENT, 80),
  player("b", FREE_AGENT, 90, "FWD"),
  player("c", "t1", 95),
  player("d", "t2", 85, "GK"),
  player("e", "t2", 80),
]

const base: PickFilter = { teamId: "t1", scope: "free", position: "all", query: "" }

describe("pickablePlayers", () => {
  it("offers only free agents by default, strongest first", () => {
    expect(pickablePlayers(roster, base).map((p) => p.id)).toEqual(["b", "a"])
  })

  it("adds other squads but never the squad being filled", () => {
    const ids = pickablePlayers(roster, { ...base, scope: "all" }).map((p) => p.id)
    expect(ids).toEqual(["b", "d", "a", "e"])
  })

  it("puts the free agent first when power is level", () => {
    const ids = pickablePlayers(roster, { ...base, scope: "all" }).map((p) => p.id)
    expect(ids.indexOf("a")).toBeLessThan(ids.indexOf("e"))
  })

  it("filters by position and name", () => {
    expect(pickablePlayers(roster, { ...base, scope: "all", position: "GK" })).toHaveLength(1)
    expect(pickablePlayers(roster, { ...base, query: "player A" }).map((p) => p.id)).toEqual(["a"])
  })
})
