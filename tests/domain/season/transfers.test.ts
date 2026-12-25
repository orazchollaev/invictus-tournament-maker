import { describe, expect, it } from "vitest"
import type { PlayerPosition } from "@/domain/types/player"
import {
  applyTransferDeals,
  planTransferWindow,
  type TransferPlayer,
  type TransferTeam,
} from "@/domain/season/transfers"
import { makeRng } from "@/domain/core/utils"

const POSITIONS: PlayerPosition[] = ["GK", "DEF", "DEF", "DEF", "MID", "MID", "MID", "FWD", "FWD"]

function league(teamCount: number) {
  const teams: TransferTeam[] = []
  const players: (TransferPlayer & { number?: number })[] = []
  for (let t = 0; t < teamCount; t++) {
    const power = 40 + t * 3
    teams.push({ id: `t${t}`, power })
    POSITIONS.forEach((position, i) => {
      players.push({
        id: `t${t}-p${i}`,
        teamId: `t${t}`,
        position,
        power: power - 10 + ((i * 7 + t * 5) % 20),
        number: i + 1,
      })
    })
  }
  return { teams, players }
}

function shape(players: TransferPlayer[]) {
  const counts = new Map<string, number>()
  for (const p of players) {
    const key = `${p.teamId}:${p.position}`
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return [...counts.entries()].sort()
}

describe("planTransferWindow", () => {
  it("makes deals, and each one is an upgrade for the buying club", () => {
    const { teams, players } = league(16)
    const deals = planTransferWindow(teams, players, makeRng(1))
    expect(deals.length).toBeGreaterThan(0)
    const byId = new Map(players.map((p) => [p.id, p]))
    for (const deal of deals) {
      const signing = byId.get(deal.playerId)!
      const swapped = byId.get(deal.swappedId)!
      expect(swapped.teamId).toBe(deal.toTeamId)
      expect(signing.position).toBe(swapped.position)
      expect(signing.power).toBeGreaterThan(swapped.power)
    }
  })

  it("moves each player at most once", () => {
    const { teams, players } = league(20)
    for (let seed = 1; seed <= 20; seed++) {
      const deals = planTransferWindow(teams, players, makeRng(seed))
      const ids = deals.flatMap((d) => [d.playerId, d.swappedId])
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it("never sells to a club far weaker than the seller", () => {
    const { teams, players } = league(20)
    const power = new Map(teams.map((t) => [t.id, t.power]))
    for (let seed = 1; seed <= 20; seed++) {
      for (const deal of planTransferWindow(teams, players, makeRng(seed))) {
        expect(power.get(deal.fromTeamId)!).toBeLessThanOrEqual(power.get(deal.toTeamId)! + 8)
      }
    }
  })

  it("leaves a locked club out on both sides", () => {
    const { teams, players } = league(12)
    const locked = new Set(["t11"])
    for (let seed = 1; seed <= 20; seed++) {
      for (const deal of planTransferWindow(teams, players, makeRng(seed), locked)) {
        expect(deal.fromTeamId).not.toBe("t11")
        expect(deal.toTeamId).not.toBe("t11")
      }
    }
  })

  it("can sign a free agent, who replaces a player that is released", () => {
    const teams: TransferTeam[] = [{ id: "a", power: 70 }]
    const players: TransferPlayer[] = [
      { id: "keeper", teamId: "a", position: "GK", power: 50 },
      { id: "free", teamId: "", position: "GK", power: 80 },
    ]
    const deals = planTransferWindow(teams, players, makeRng(3))
    expect(deals).toEqual([
      { playerId: "free", fromTeamId: "", toTeamId: "a", swappedId: "keeper" },
    ])
  })

  it("does nothing without players", () => {
    expect(planTransferWindow([{ id: "a", power: 50 }], [], makeRng(1))).toEqual([])
  })
})

describe("applyTransferDeals", () => {
  it("keeps every squad's size and position balance", () => {
    const { teams, players } = league(16)
    const before = shape(players)
    applyTransferDeals(players, planTransferWindow(teams, players, makeRng(7)))
    expect(shape(players)).toEqual(before)
  })

  it("swaps the two players' clubs and shirt numbers", () => {
    const players = [
      { id: "in", teamId: "b", number: 9 },
      { id: "out", teamId: "a", number: 18 },
    ]
    applyTransferDeals(players, [
      { playerId: "in", fromTeamId: "b", toTeamId: "a", swappedId: "out" },
    ])
    expect(players).toEqual([
      { id: "in", teamId: "a", number: 18 },
      { id: "out", teamId: "b", number: 9 },
    ])
  })
})
