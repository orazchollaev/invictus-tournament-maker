// tests/data/tournament/store/undo.test.ts
//
// One step of undo for simulations: the tournament as it stood before the
// last simulation comes back, and anything done by hand afterwards drops it.
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createPinia, setActivePinia } from "pinia"
import type { Tournament } from "@/domain/types/tournament"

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
vi.mock("@/shared/lib/idbStorage", () => ({
  idbStorage: {
    getItem: vi.fn(async () => undefined),
    setItem: vi.fn(async () => {}),
    removeItem: vi.fn(async () => {}),
  },
}))

const { useTournamentStore } = await import("@/data/tournament/store")
const { useTeamsStore } = await import("@/data/teams/store")

function record(): Tournament {
  return {
    id: "a",
    name: "Cup",
    season: 1,
    format: "bracket",
    teamIds: ["x", "y"],
    rounds: [{ name: "Final", matches: [{ id: "m", homeId: "x", awayId: "y", result: null }] }],
    winnerId: null,
    createdAt: 1700000000000,
  }
}

async function loaded() {
  db.set("tournament:item:a", JSON.stringify(record()))
  db.set("tournament:index", JSON.stringify(["a"]))
  useTeamsStore().teams = [
    { id: "x", name: "X", color: "#111111", power: 80 },
    { id: "y", name: "Y", color: "#222222", power: 70 },
  ]
  const store = useTournamentStore()
  await store.hydrate()
  return store
}

const final = (store: ReturnType<typeof useTournamentStore>) =>
  store.tournaments[0].rounds[0].matches[0]

beforeEach(() => {
  db.clear()
  setActivePinia(createPinia())
})

describe("undo last simulation", () => {
  it("has nothing to undo before anything is simulated", async () => {
    const store = await loaded()
    expect(store.canUndo("a")).toBe(false)
    expect(store.undoLastSimulation("a")).toBe(false)
  })

  it("takes a simulated tournament back to how it stood", async () => {
    const store = await loaded()
    store.simulateTournament("a")
    expect(final(store).result).not.toBeNull()
    expect(store.canUndo("a")).toBe(true)

    expect(store.undoLastSimulation("a")).toBe(true)
    expect(final(store).result).toBeNull()
    expect(store.tournaments[0].winnerId).toBeNull()
    expect(store.canUndo("a")).toBe(false)
    // The undo is a change like any other: it still needs saving.
    expect(store.hasUnsaved("a")).toBe(true)
  })

  it("covers a single simulated match too", async () => {
    const store = await loaded()
    store.simulateFixture("a", { kind: "knockout", roundIdx: 0, matchIdx: 0 })
    expect(store.canUndo("a")).toBe(true)
    store.undoLastSimulation("a")
    expect(final(store).result).toBeNull()
  })

  it("is dropped by a change made by hand after the simulation", async () => {
    const store = await loaded()
    store.simulateTournament("a")
    store.renameTournament("a", "Renamed")
    expect(store.canUndo("a")).toBe(false)
    expect(store.undoLastSimulation("a")).toBe(false)
    expect(final(store).result).not.toBeNull()
  })

  it("is dropped by a result typed in by hand", async () => {
    const store = await loaded()
    store.simulateTournament("a")
    store.setResult("a", { kind: "knockout", roundIdx: 0, matchIdx: 0 }, { home: 3, away: 0 })
    expect(store.canUndo("a")).toBe(false)
  })
})
