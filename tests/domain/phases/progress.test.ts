import { describe, expect, it } from "vitest"
import { createLeague, createTournament, matchProgress } from "@/domain"
import { makeTeams } from "@tests/domain/helpers"

describe("matchProgress", () => {
  it("counts rounds still waiting for their teams", () => {
    const t = createTournament("Cup", makeTeams(8))
    expect(matchProgress(t)).toEqual({ played: 0, total: 7 })
    t.rounds[0].matches[0].result = { home: 1, away: 0 }
    expect(matchProgress(t)).toEqual({ played: 1, total: 7 })
  })

  it("leaves round-one byes out", () => {
    expect(matchProgress(createTournament("Cup", makeTeams(6)))).toEqual({ played: 0, total: 5 })
  })

  it("counts both legs of a tie before the second is played", () => {
    const t = createTournament("Cup", makeTeams(2))
    const final = t.rounds[0].matches[0]
    final.result = { home: 1, away: 0 }
    final.leg2Result = null
    expect(matchProgress(t)).toEqual({ played: 1, total: 2 })
    final.leg2Result = { home: 0, away: 0 }
    expect(matchProgress(t)).toEqual({ played: 2, total: 2 })
  })

  it("counts every league match", () => {
    expect(matchProgress(createLeague("League", makeTeams(4), 1, "double")).total).toBe(12)
  })
})
