import { describe, it, expect } from "vitest"
import { ref } from "vue"
import type { Team } from "@/modules/teams/types"
import type { Tournament } from "@/modules/tournament/types"
import { makeTeams } from "@/engine/__tests__/helpers"
import { useCrudActions } from "../crud"
import { useSeasonActions } from "../seasons"
import { useBracketActions } from "../bracket"
import { useThirdPlaceActions } from "../third-place"

function setup(teams: Team[] = makeTeams(8)) {
  const tournaments = ref<Tournament[]>([])
  const active = ref<string | null>(null)
  const crud = {
    ...useCrudActions(tournaments, active, () => teams),
    ...useSeasonActions(tournaments, active, () => teams),
  }
  const third = useThirdPlaceActions(tournaments, () => teams)
  const bracket = useBracketActions(tournaments, () => teams, third.simulateThirdPlace)
  const ids = teams.map((t) => t.id)
  return { tournaments, active, crud, bracket, third, teams, ids }
}

describe("create", () => {
  it("selects the tournament it just made", () => {
    const { crud, active, tournaments } = setup()
    const id = crud.create("Cup", ["t1", "t2", "t3", "t4"])
    expect(active.value).toBe(id)
    expect(tournaments.value).toHaveLength(1)
  })

  it("only enters the teams that were picked", () => {
    const { crud, tournaments } = setup()
    crud.create("Cup", ["t1", "t2", "t3", "t4"])
    expect(tournaments.value[0].teamIds).toHaveLength(4)
  })

  /** Reusing a name starts the next season of it, not a second season 1. */
  it("numbers seasons per name", () => {
    const { crud, tournaments, ids } = setup()
    crud.create("Cup", ids)
    crud.create("Cup", ids)
    crud.create("Other", ids)

    expect(tournaments.value.map((t) => `${t.name} ${t.season}`)).toEqual([
      "Cup 1",
      "Cup 2",
      "Other 1",
    ])
  })

  it("records how the bracket was drawn", () => {
    const { crud, tournaments, ids } = setup()
    crud.create("Random", ids)
    crud.create("Seeded", ids, true)
    crud.create("Manual", ids, false, ids)

    expect(tournaments.value.map((t) => t.drawType)).toEqual(["random", "seeded", "manual"])
  })
})

describe("renameTournament, remove and getById", () => {
  it("finds a tournament by id and forgets it on remove", () => {
    const { crud, ids } = setup()
    const id = crud.create("Cup", ids)

    crud.renameTournament(id, "Renamed")
    expect(crud.getById(id)?.name).toBe("Renamed")

    crud.remove(id)
    expect(crud.getById(id)).toBeUndefined()
  })

  it("ignores an id it does not have", () => {
    const { crud, tournaments, ids } = setup()
    crud.create("Cup", ids)
    const before = JSON.stringify(tournaments.value)

    crud.renameTournament("nope", "x")
    crud.remove("nope")
    crud.resetResults("nope")

    expect(JSON.stringify(tournaments.value)).toBe(before)
    expect(crud.isTournamentFinished("nope")).toBe(false)
  })
})

describe("resetResults", () => {
  it("returns a played bracket to unplayed and drops the champion", () => {
    const { crud, bracket, ids } = setup()
    const id = crud.create("Cup", ids)
    const t = crud.getById(id)!

    for (let m = 0; m < t.rounds[0].matches.length; m++) bracket.setResult(id, 0, m, 2, 0)
    bracket.setResult(id, 1, 0, 1, 0)
    bracket.setResult(id, 1, 1, 1, 0)
    bracket.setResult(id, 2, 0, 1, 0)
    expect(t.winnerId).not.toBeNull()
    expect(crud.isTournamentFinished(id)).toBe(true)

    crud.resetResults(id)
    expect(t.winnerId).toBeNull()
    expect(t.rounds.flatMap((r) => r.matches).every((m) => m.result === null)).toBe(true)
    expect(crud.isTournamentFinished(id)).toBe(false)
  })

  /**
   * Round one is the seeding, so it keeps its pairings; every later round is
   * filled by results and has to empty out again.
   */
  it("keeps the first-round pairings and empties the later rounds", () => {
    const { crud, bracket, ids } = setup()
    const id = crud.create("Cup", ids)
    const t = crud.getById(id)!
    for (let m = 0; m < t.rounds[0].matches.length; m++) bracket.setResult(id, 0, m, 2, 0)

    crud.resetResults(id)
    expect(t.rounds[0].matches.every((m) => m.homeId && m.awayId)).toBe(true)
    expect(t.rounds[1].matches.every((m) => m.homeId === null && m.awayId === null)).toBe(true)
  })

  it("empties the third-place match too", () => {
    const { crud, bracket, third, ids } = setup()
    const id = crud.create("Cup", ids)
    const t = crud.getById(id)!
    for (let m = 0; m < t.rounds[0].matches.length; m++) bracket.setResult(id, 0, m, 2, 0)
    third.toggleThirdPlace(id)
    bracket.setResult(id, 1, 0, 1, 0)
    bracket.setResult(id, 1, 1, 1, 0)
    third.setThirdPlaceResult(id, 3, 0)
    expect(t.thirdPlaceMatch!.result).not.toBeNull()

    crud.resetResults(id)
    expect(t.thirdPlaceMatch!.result).toBeNull()
    expect(t.thirdPlaceMatch!.homeId).toBeNull()
  })

  it("is not finished while a two-legged third-place tie still owes leg 2", () => {
    const { crud, bracket, third, ids } = setup()
    const id = crud.create("Cup", ids)
    third.toggleThirdPlace(id)
    third.setThirdPlaceLegMode(id, "double")
    bracket.simulateAll(id)
    expect(crud.isTournamentFinished(id)).toBe(true)

    third.clearThirdPlaceLeg2Result(id)
    expect(crud.isTournamentFinished(id)).toBe(false)
  })

  it("keeps byes resolved so the bracket can be played again", () => {
    const { crud, bracket, third, ids } = setup(makeTeams(6))
    const id = crud.create("Cup", ids, true)
    const t = crud.getById(id)!
    third.toggleThirdPlace(id)
    third.setThirdPlaceLegMode(id, "double")
    bracket.simulateAll(id)
    expect(t.winnerId).not.toBeNull()

    crud.resetResults(id)
    expect(t.thirdPlaceMatch!.leg2Result).toBeNull()
    bracket.simulateAll(id)
    expect(t.winnerId).not.toBeNull()
  })
})

describe("createLeagueTournament", () => {
  it("builds a league with a full round robin and no bracket", () => {
    const { crud, ids } = setup()
    const id = crud.createLeagueTournament("League", ids.slice(0, 4))
    const t = crud.getById(id)!

    expect(t.league).toBeDefined()
    expect(t.rounds).toHaveLength(0)
    const played = t.league!.matchdays.flatMap((md) => md.matches)
    expect(played).toHaveLength(6) // 4 teams, single round robin
  })

  it("resets a played league without leaving a stale table", () => {
    const { crud, ids } = setup()
    const id = crud.createLeagueTournament("League", ids.slice(0, 4))
    const t = crud.getById(id)!
    for (const md of t.league!.matchdays) {
      for (const m of md.matches) m.result = { home: 2, away: 0 }
    }

    crud.resetResults(id)
    expect(t.league!.matchdays.flatMap((md) => md.matches).every((m) => m.result === null)).toBe(
      true
    )
    expect(t.league!.standings.every((s) => s.played === 0 && s.pts === 0)).toBe(true)
    expect(t.winnerId).toBeNull()
  })

  it("keeps point adjustments in the table after a reset", () => {
    const { crud, ids } = setup()
    const id = crud.createLeagueTournament("League", ids.slice(0, 4))
    const t = crud.getById(id)!
    t.teamPointAdjustments = { t2: -3 }

    crud.resetResults(id)
    expect(t.league!.standings.find((s) => s.teamId === "t2")!.pts).toBe(-3)
  })
})

/**
 * A league or swiss playoff keeps its double-elimination flag on the
 * tournament, next to the leg modes, so the next season has to carry it the
 * same way — it used to start the playoff as a single bracket.
 */
describe("newSeason keeps a double-elimination playoff", () => {
  function finished(t: Tournament) {
    t.winnerId = t.teamIds[0]
  }
  const playoff = { enabled: true, qualifierCount: 4, seedMode: "seeded" as const, started: false }

  it("league", () => {
    const { crud, tournaments, ids } = setup()
    const id = crud.createLeagueTournament("League", ids)
    const t = tournaments.value.find((x) => x.id === id)!
    t.leaguePlayoff = { ...playoff }
    t.doubleElim = true
    finished(t)
    const nextId = crud.newSeason(id)
    const next = tournaments.value.find((x) => x.id === nextId)!
    expect(next.doubleElim).toBe(true)
  })

  it("swiss", () => {
    const { crud, tournaments, ids } = setup()
    const id = crud.createSwiss("Swiss", ids, {
      opponentCount: 3,
      potCount: 1,
      balanceHomeAway: true,
      playoffQualifierCount: 4,
      doubleElim: true,
    })
    const t = tournaments.value.find((x) => x.id === id)!
    expect(t.doubleElim).toBe(true)
    finished(t)
    const nextId = crud.newSeason(id)
    const next = tournaments.value.find((x) => x.id === nextId)!
    expect(next.doubleElim).toBe(true)
  })

  it("does not switch it on for a single-bracket playoff", () => {
    const { crud, tournaments, ids } = setup()
    const id = crud.createLeagueTournament("League", ids)
    const t = tournaments.value.find((x) => x.id === id)!
    t.leaguePlayoff = { ...playoff }
    finished(t)
    const nextId = crud.newSeason(id)
    const next = tournaments.value.find((x) => x.id === nextId)!
    expect(next.doubleElim).toBeFalsy()
  })
})

describe("newSeason with links", () => {
  it("records only the teams the links brought in, not regulars who also qualified", () => {
    const { crud, tournaments } = setup()
    const leagueId = crud.createLeagueTournament("L", ["t1", "t5", "t6", "t7"])
    const league = tournaments.value.find((t) => t.id === leagueId)!
    league.winnerId = "t1"
    const cupId = crud.create("Cup", ["t1", "t2", "t3", "t4"])
    const cup = tournaments.value.find((t) => t.id === cupId)!
    cup.links = [{ id: "a", source: "L", fromRank: 1, toRank: 2 }]
    cup.winnerId = "t1"

    const nextId = crud.newSeason(cupId)!
    const next = tournaments.value.find((t) => t.id === nextId)!
    expect(next.teamIds).toContain("t1")
    expect(next.teamIds).toHaveLength(5)
    expect(next.linkedTeamIds).toHaveLength(1)
    expect(next.linkedTeamIds).not.toContain("t1")
  })
})
