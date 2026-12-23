import { describe, it, expect } from "vitest"
import { ref } from "vue"
import type { Tournament } from "@/modules/tournament/types"
import { makeTeams } from "@/engine/__tests__/helpers"
import { createLeague, createMultiTierLeague } from "@/engine/formats/tournament"
import { useLeagueActions } from "../league"

const teams = makeTeams(8)

describe("clearing a result in a finished league", () => {
  it("drops the champion of a single table", () => {
    const t = createLeague("L", teams.slice(0, 4))
    const league = useLeagueActions(ref<Tournament[]>([t]), () => teams)
    league.simAllLeague(t.id)
    expect(t.winnerId).not.toBeNull()

    league.clearLeagueResult(t.id, 0, 0)
    expect(t.winnerId).toBeNull()
  })

  it("drops the champion of a multi-tier league", () => {
    const t = createMultiTierLeague(
      "P",
      [
        { name: "D1", teams: teams.slice(0, 4) },
        { name: "D2", teams: teams.slice(4, 8) },
      ],
      1,
      "single",
      1
    )
    const league = useLeagueActions(ref<Tournament[]>([t]), () => teams)
    league.simAllTiers(t.id)
    expect(t.winnerId).not.toBeNull()

    league.clearTierResult(t.id, 1, 0, 0)
    expect(t.winnerId).toBeNull()
  })
})
