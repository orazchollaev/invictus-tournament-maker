import { describe, it, expect } from "vitest"
import { ref } from "vue"
import type { Tournament } from "@/domain/types/tournament"
import { makeTeams } from "@tests/domain/helpers"
import { createMultiTierLeague } from "@/domain/formats/tournament"
import { createCustomTournament, createPhase } from "@/domain/phases/phaseFactory"
import { useDrawActions } from "@/data/tournament/store/draw"

const teams = makeTeams(13)

function multiTier() {
  const t = createMultiTierLeague(
    "Pyramid",
    [
      { name: "D1", teams: teams.slice(0, 6) },
      { name: "D2", teams: teams.slice(6, 12) },
    ],
    1,
    "single",
    1
  )
  const draw = useDrawActions(ref<Tournament[]>([t]), () => teams)
  return { t, draw }
}

function fixtureIds(t: Tournament, tierIdx: number): Set<string> {
  const ms = t.tiers![tierIdx].league.matchdays.flatMap((md) => md.matches)
  return new Set(ms.flatMap((m) => [m.homeId, m.awayId]))
}

describe("adding and removing teams in a multi-tier league", () => {
  it("puts a new team into a division with fixtures and a table row", () => {
    const { t, draw } = multiTier()
    draw.addTeamToTournament(t.id, "t13")
    const tier = t.tiers!.findIndex((x) => x.teamIds.includes("t13"))
    expect(tier).toBeGreaterThanOrEqual(0)
    expect(fixtureIds(t, tier).has("t13")).toBe(true)
    expect(t.tiers![tier].league.standings.some((s) => s.teamId === "t13")).toBe(true)
    expect(t.teamIds).toHaveLength(13)
  })

  it("takes a removed team out of its division entirely", () => {
    const { t, draw } = multiTier()
    draw.removeTeamFromTournament(t.id, "t1")
    expect(t.tiers![0].teamIds).not.toContain("t1")
    expect(fixtureIds(t, 0).has("t1")).toBe(false)
    expect(t.tiers![0].league.standings.some((s) => s.teamId === "t1")).toBe(false)
    expect(t.tiers!.flatMap((x) => x.teamIds)).toEqual(t.teamIds)
  })
})

describe("adding teams to a custom tournament", () => {
  it("leaves the phase graph alone", () => {
    const lg = createPhase("league", { name: "L", teamCount: 6, isFinal: true })
    const c = createCustomTournament("C", teams.slice(0, 6), { phases: [lg], phaseEdges: [] })!
    const draw = useDrawActions(ref<Tournament[]>([c]), () => teams)
    draw.addTeamToTournament(c.id, "t7")
    expect(c.format).toBe("custom")
    expect(c.teamIds).toHaveLength(6)
    expect(c.rounds).toHaveLength(0)
  })
})
