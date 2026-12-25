import { describe, expect, it } from "vitest"
import { allMatches, createLeague } from "@/domain"
import { makeTeams } from "@tests/domain/helpers"
import type { Player } from "@/domain/types/player"
import { nextManagedFixture } from "@/domain/manager/managerFixtures"
import { opponentReport } from "@/domain/manager/managerOpponent"

describe("opponentReport", () => {
  it("reads the opponent's form from its own side of each match, oldest first", () => {
    const teams = makeTeams(4)
    const t = createLeague("L", teams, 1, "double")
    t.manager = { teamId: teams[0].id, formation: "4-3-3", style: "balanced", startedAt: 0 }
    const rival = teams[1]
    const theirs = allMatches(t).filter(
      (e) => ![e.homeId, e.awayId].includes(teams[0].id) && [e.homeId, e.awayId].includes(rival.id)
    )
    // The rival wins 2-0, then loses 1-3, whichever ground it is on.
    const scores = [
      [2, 0],
      [1, 3],
    ]
    scores.forEach(([own, other], i) => {
      const home = theirs[i].homeId === rival.id
      theirs[i].match.result = home ? { home: own, away: other } : { home: other, away: own }
    })
    const squad = [
      { id: "a", teamId: rival.id, name: "A", position: "MID", power: 70 },
      { id: "b", teamId: rival.id, name: "B", position: "FWD", power: 82 },
    ] as Player[]

    const report = opponentReport(t, nextManagedFixture(t)!, rival, squad)

    expect(report.form).toEqual([
      { outcome: "win", goalsFor: 2, goalsAgainst: 0 },
      { outcome: "loss", goalsFor: 1, goalsAgainst: 3 },
    ])
    expect(report.keyPlayer?.id).toBe("b")
    expect(report.missing).toEqual([])
    // No coach: the setup the live match gives such a side.
    expect(report.tactics).toEqual({ formation: "4-3-3", style: "balanced" })
  })
})
