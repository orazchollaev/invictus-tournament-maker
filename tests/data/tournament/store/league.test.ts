import { describe, it, expect } from "vitest"
import { ref } from "vue"
import type { Tournament } from "@/domain/types/tournament"
import { makeTeams } from "@tests/domain/helpers"
import { usePlayActions } from "@/data/tournament/store/play"
import { createLeague, createMultiTierLeague } from "@/domain/formats/tournament"

const teams = makeTeams(8)

describe("clearing a result in a finished league", () => {
  it("drops the champion of a single table", () => {
    const t = createLeague("L", teams.slice(0, 4))
    const play = usePlayActions(ref<Tournament[]>([t]), () => teams)
    play.simulateStage(t.id, { kind: "league" })
    expect(t.winnerId).not.toBeNull()

    play.clearResult(t.id, { kind: "league", matchdayIdx: 0, matchIdx: 0 })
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
    const play = usePlayActions(ref<Tournament[]>([t]), () => teams)
    play.simulateStage(t.id, { kind: "league" })
    expect(t.winnerId).not.toBeNull()

    play.clearResult(t.id, { kind: "league", tierIdx: 1, matchdayIdx: 0, matchIdx: 0 })
    expect(t.winnerId).toBeNull()
  })
})
