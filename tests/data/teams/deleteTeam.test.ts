// tests/data/teams/deleteTeam.test.ts
//
// A team playing in a tournament cannot be deleted. The check has to read the
// tournaments as they are now: deleting one replaces the store's whole list.
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createPinia, setActivePinia } from "pinia"

const db = new Map<string, unknown>()

vi.mock("idb-keyval", () => ({
  get: vi.fn(async (key: string) => db.get(key)),
  set: vi.fn(async (key: string, value: unknown) => {
    db.set(key, value)
  }),
  del: vi.fn(async (key: string) => {
    db.delete(key)
  }),
  keys: vi.fn(async () => [...db.keys()]),
}))

const { useTournamentStore } = await import("@/data/tournament/store")
const { useTeamsStore } = await import("@/data/teams/store")
const { deleteTeam } = await import("@/data/teams/deleteTeam")
const { usePlayersStore } = await import("@/data/players/store")

function record(id: string, teamIds: string[]) {
  return {
    id,
    name: id,
    season: 1,
    format: "bracket" as const,
    teamIds,
    rounds: [],
    winnerId: null,
    createdAt: 1700000000000,
  }
}

/** The app's own start order: tournaments are loaded before the teams store exists. */
async function loaded() {
  for (const t of [record("t1", ["a"]), record("t2", ["b"])]) {
    db.set(`tournament:item:${t.id}`, JSON.stringify(t))
  }
  db.set("tournament:index", JSON.stringify(["t1", "t2"]))
  const tournaments = useTournamentStore()
  await tournaments.hydrate()
  const teams = useTeamsStore()
  teams.teams = ["a", "b", "c"].map((id) => ({ id, name: id, color: "#111111", power: 50 }))
  return { tournaments, teams, ids: () => teams.teams.map((t) => t.id) }
}

beforeEach(() => {
  db.clear()
  setActivePinia(createPinia())
})

describe("deleting a team", () => {
  it("is refused while a tournament uses it", async () => {
    const { ids } = await loaded()
    expect(deleteTeam("a")).toBe(false)
    expect(ids()).toEqual(["a", "b", "c"])
  })

  it("is allowed once that tournament has been deleted", async () => {
    const { tournaments, ids } = await loaded()
    tournaments.remove("t1")
    expect(deleteTeam("a")).toBe(true)
    expect(ids()).toEqual(["b", "c"])
  })

  it("is refused for a tournament added after another was deleted", async () => {
    const { tournaments, ids } = await loaded()
    tournaments.remove("t1")
    tournaments.tournaments.push(record("t3", ["c"]))
    expect(deleteTeam("c")).toBe(false)
    expect(ids()).toEqual(["a", "b", "c"])
  })

  it("takes the club's players with it, and only those", async () => {
    await loaded()
    const players = usePlayersStore()
    const player = (id: string, teamId: string) =>
      ({ id, teamId, name: id, position: "MID", power: 50 }) as const
    players.players = [player("p1", "c"), player("p2", "a")]
    deleteTeam("c")
    expect(players.players.map((p) => p.id)).toEqual(["p2"])
  })
})
