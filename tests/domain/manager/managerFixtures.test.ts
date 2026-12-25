import { describe, expect, it } from "vitest"
import { ref } from "vue"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import { makeTeams } from "@tests/domain/helpers"
import { usePlayActions } from "@/data/tournament/store/play"
import { useCreateActions } from "@/data/tournament/store/create"
import { useCrudActions } from "@/data/tournament/store/crud"
import {
  hasPendingManagedFixture,
  isManagedMatch,
  legOf,
  managedSideOf,
  managedUnavailability,
  nextManagedFixture,
  pendingManagedFixtures,
} from "@/domain/manager/managerFixtures"

function setup(teams: Team[] = makeTeams(8)) {
  const tournaments = ref<Tournament[]>([])
  const active = ref<string | null>(null)
  const getTeams = () => teams
  const crud = {
    ...useCreateActions(tournaments, active, getTeams),
    ...useCrudActions(tournaments, active, getTeams),
  }
  const play = usePlayActions(tournaments, getTeams)
  const ids = teams.map((t) => t.id)
  return { tournaments, crud, play, teams, ids }
}

function manage(t: Tournament, teamId: string) {
  t.manager = { teamId, formation: "4-4-2", style: "balanced", startedAt: 0 }
}

describe("without a manager", () => {
  it("has nothing pending and nothing to play next", () => {
    const { crud, tournaments, ids } = setup()
    crud.create("Cup", ids)
    const t = tournaments.value[0]
    expect(pendingManagedFixtures(t)).toEqual([])
    expect(nextManagedFixture(t)).toBeNull()
    expect(hasPendingManagedFixture(t)).toBe(false)
    expect(isManagedMatch(t, t.rounds[0].matches[0].id)).toBe(false)
  })
})

describe("a knockout bracket", () => {
  it("finds the managed team's own tie", () => {
    const { crud, tournaments, ids } = setup()
    crud.create("Cup", ids)
    const t = tournaments.value[0]
    manage(t, "t1")

    const entry = nextManagedFixture(t)!
    expect(entry).not.toBeNull()
    expect([entry.homeId, entry.awayId]).toContain("t1")
    expect(entry.source.kind).toBe("knockout")
    expect(isManagedMatch(t, entry.match.id, legOf(entry))).toBe(true)
  })

  it("says which end of the pitch the managed team is at", () => {
    const { crud, tournaments, ids } = setup()
    crud.create("Cup", ids)
    const t = tournaments.value[0]
    manage(t, "t1")

    const entry = nextManagedFixture(t)!
    const side = managedSideOf(t, entry)
    expect(side).not.toBeNull()
    expect(entry[side === "home" ? "homeId" : "awayId"]).toBe("t1")
  })

  it("waits for an opponent before offering the next round", () => {
    const { crud, play, tournaments, ids } = setup()
    const id = crud.create("Cup", ids)!
    const t = tournaments.value[0]
    manage(t, "t1")

    const first = nextManagedFixture(t)!
    const matchIdx = t.rounds[0].matches.findIndex((m) => m.id === first.match.id)
    play.setResult(
      id,
      { kind: "knockout", roundIdx: 0, matchIdx },
      { home: first.homeId === "t1" ? 3 : 0, away: first.homeId === "t1" ? 0 : 3 }
    )

    // Through, but the semi-final slot opposite is still empty — there is no
    // fixture to manage until somebody fills it.
    expect(hasPendingManagedFixture(t)).toBe(false)

    t.rounds[0].matches.forEach((_, i) => {
      if (i !== matchIdx)
        play.setResult(id, { kind: "knockout", roundIdx: 0, matchIdx: i }, { home: 2, away: 0 })
    })

    const second = nextManagedFixture(t)!
    expect(second.match.id).not.toBe(first.match.id)
    expect(second.source).toMatchObject({ kind: "knockout", roundIdx: 1 })
  })

  it("ignores a bye", () => {
    // Six teams in a bracket of eight leaves two slots empty.
    const { crud, tournaments } = setup()
    crud.create("Cup", ["t1", "t2", "t3", "t4", "t5", "t6"])
    const t = tournaments.value[0]
    for (const teamId of ["t1", "t2", "t3", "t4", "t5", "t6"]) {
      manage(t, teamId)
      const entry = nextManagedFixture(t)
      if (entry) {
        expect(entry.homeId).not.toBeNull()
        expect(entry.awayId).not.toBeNull()
      }
    }
  })

  it("sees the second leg of a two-legged tie as its own fixture", () => {
    const { crud, play, tournaments, ids } = setup()
    const id = crud.create("Cup", ids)!
    const t = tournaments.value[0]
    t.rounds[0].matches.forEach((m) => (m.leg2Result = null))
    manage(t, "t1")

    const leg1 = nextManagedFixture(t)!
    const matchIdx = t.rounds[0].matches.findIndex((m) => m.id === leg1.match.id)
    play.setResult(id, { kind: "knockout", roundIdx: 0, matchIdx }, { home: 1, away: 1 })

    const leg2 = nextManagedFixture(t)!
    expect(leg2.match.id).toBe(leg1.match.id)
    expect(legOf(leg2)).toBe(2)
    // The fixture is reversed for the return.
    expect(leg2.homeId).toBe(leg1.awayId)
  })
})

describe("a league season", () => {
  it("walks the matchdays in order", () => {
    const { crud, tournaments, ids } = setup()
    crud.createLeagueTournament("Liga", ids)
    const t = tournaments.value[0]
    manage(t, "t3")

    const pending = pendingManagedFixtures(t)
    // Seven opponents, once each.
    expect(pending).toHaveLength(7)
    expect(pending.every((e) => e.homeId === "t3" || e.awayId === "t3")).toBe(true)
    expect(nextManagedFixture(t)!.match.id).toBe(pending[0].match.id)
  })

  it("empties as the season is played out", () => {
    const { crud, play, tournaments, ids } = setup()
    const id = crud.createLeagueTournament("Liga", ids)!
    const t = tournaments.value[0]
    manage(t, "t3")

    play.simulateStage(id, { kind: "league" })
    expect(pendingManagedFixtures(t)).toEqual([])
    expect(nextManagedFixture(t)).toBeNull()
    expect(hasPendingManagedFixture(t)).toBe(false)
  })
})

describe("a group stage", () => {
  it("finds the managed team's group matches", () => {
    const { crud, tournaments, ids } = setup()
    crud.create("Cup", ids, { groupCount: 2 })
    const t = tournaments.value[0]
    expect(t.groups?.length).toBe(2)
    manage(t, "t1")

    const pending = pendingManagedFixtures(t)
    expect(pending.length).toBeGreaterThan(0)
    expect(pending[0].source.kind).toBe("group")
  })

  it("is clear once the group is done and the bracket has not been seeded", () => {
    const { crud, play, tournaments, ids } = setup()
    const id = crud.create("Cup", ids, { groupCount: 2 })!
    const t = tournaments.value[0]
    manage(t, "t1")

    play.simulateStage(id, { kind: "group" })
    expect(hasPendingManagedFixture(t)).toBe(false)
  })
})

/**
 * Regression: `MatchScoreModal`'s `managedSquads` only ever filtered out an
 * *injured* player before handing the squad to the match — a player serving
 * a one-match ban for a red card in the previous fixture (this function's
 * own `suspended` set, already shown as blocked in the lineup panel) stayed
 * fully eligible, and could still be seated by `buildLineup`'s draw even
 * though he was never a pick the manager could actually make.
 */
describe("managedUnavailability", () => {
  it("suspends the player who was sent off in the team's last played match", () => {
    const { crud, tournaments, ids } = setup()
    crud.createLeagueTournament("Liga", ids)
    const t = tournaments.value[0]
    manage(t, "t3")

    const played = t.league!.matchdays[0].matches.find(
      (m) => m.homeId === "t3" || m.awayId === "t3"
    )!
    const side = played.homeId === "t3" ? "home" : "away"
    played.result = {
      home: 1,
      away: 0,
      stats: {
        events: [{ minute: 40, type: "red", side, playerId: "sent-off-player" }],
        lines: [],
        team: {
          possession: 50,
          shots: [5, 5],
          onTarget: [2, 2],
          corners: [3, 3],
          fouls: [3, 3],
          xg: [1, 1],
          bigChances: [1, 1],
          offsides: [0, 0],
        },
      },
    }

    const { suspended, injured } = managedUnavailability(t)
    expect(suspended.has("sent-off-player")).toBe(true)
    expect(injured.has("sent-off-player")).toBe(false)
  })

  it("never suspends anyone before the team has played a match", () => {
    const { crud, tournaments, ids } = setup()
    crud.createLeagueTournament("Liga", ids)
    const t = tournaments.value[0]
    manage(t, "t3")

    expect(managedUnavailability(t).suspended.size).toBe(0)
  })
})

describe("isManagedMatch", () => {
  it("is false for a match the managed team is not in", () => {
    const { crud, tournaments, ids } = setup()
    crud.create("Cup", ids)
    const t = tournaments.value[0]
    manage(t, "t1")

    const mine = nextManagedFixture(t)!
    const other = t.rounds[0].matches.find((m) => m.id !== mine.match.id)!
    expect(isManagedMatch(t, other.id)).toBe(false)
  })

  it("is false for an id that is not in this tournament at all", () => {
    const { crud, tournaments, ids } = setup()
    crud.create("Cup", ids)
    const t = tournaments.value[0]
    manage(t, "t1")
    expect(isManagedMatch(t, "nope")).toBe(false)
  })
})
