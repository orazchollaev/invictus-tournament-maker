// tests/data/tournament/persistence.test.ts
//
// Storage failure tests. The rule every case here checks is the same one:
// IndexedDB is allowed to fail, and the app is not allowed to fail with it.
//
// These are the failures that actually happen on a phone — a database that
// will not open because another tab is mid-upgrade, a write refused for quota,
// a record truncated by a kill mid-save, an index that no longer parses — and
// each of them once ended the same way: loadTournaments rejected, hydrate never
// resolved, and the user got a blank screen with their data still on disk.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { gunzipSync } from "node:zlib"
import type { Tournament } from "@/domain/types/tournament"

/** An in-memory stand-in for IndexedDB, with failures we can switch on. */
const db = new Map<string, unknown>()
const fail = {
  get: null as string | null,
  set: null as string | null,
  keys: false,
  del: false,
}

vi.mock("idb-keyval", () => ({
  get: vi.fn(async (key: string) => {
    if (fail.get !== null && (fail.get === "*" || fail.get === key)) {
      throw new Error("read failed")
    }
    return db.get(key)
  }),
  set: vi.fn(async (key: string, value: unknown) => {
    if (fail.set !== null && (fail.set === "*" || fail.set === key)) {
      throw new Error("QuotaExceededError")
    }
    db.set(key, value)
  }),
  del: vi.fn(async (key: string) => {
    if (fail.del) throw new Error("delete failed")
    db.delete(key)
  }),
  keys: vi.fn(async () => {
    if (fail.keys) throw new Error("keys failed")
    return [...db.keys()]
  }),
}))

// The legacy-blob path goes through this rather than idb-keyval directly, and
// its real implementation reaches for localStorage, which node does not have.
const legacy = new Map<string, string>()
vi.mock("@/shared/lib/idbStorage", () => ({
  // One transaction: refused as a whole, before anything is touched.
  commitRecords: vi.fn(async (remove: string[], put: [string, unknown][]) => {
    if (fail.set !== null && put.some(([k]) => fail.set === "*" || fail.set === k)) {
      throw new Error("QuotaExceededError")
    }
    const target = (key: string) =>
      (key.startsWith("tournament:") ? db : legacy) as Map<string, unknown>
    for (const key of remove) target(key).delete(key)
    for (const [key, value] of put) target(key).set(key, value)
  }),
  idbStorage: {
    getItem: vi.fn(async (key: string) => legacy.get(key)),
    setItem: vi.fn(async (key: string, value: string | Promise<string>) => {
      legacy.set(key, await value)
    }),
    removeItem: vi.fn(async (key: string) => {
      legacy.delete(key)
    }),
  },
}))

const { loadTournaments, unreadableTournamentIds } =
  await import("@/data/tournament/persistence/load")
const { loadPersistedMeta } = await import("@/data/tournament/persistence/meta")
const { clearAllTournaments, replaceAllTournaments } =
  await import("@/data/tournament/persistence/replaceLibrary")
const {
  saveTournament,
  saveIndex,
  deleteTournamentRecord,
  saveTournamentNow,
  freezeWrites,
  flushPendingSaves,
  SAVE_DEBOUNCE_MS,
  SAVE_MAX_WAIT_MS,
} = await import("@/data/tournament/persistence/saveQueue")
const idb = await import("idb-keyval")

const ITEM = "tournament:item:"
const INDEX = "tournament:index"

function tournament(id: string, name = "Cup"): Tournament {
  return {
    id,
    name,
    season: 1,
    format: "bracket",
    teamIds: ["a", "b"],
    rounds: [
      { name: "Final", matches: [{ id: `${id}-m`, homeId: "a", awayId: "b", result: null }] },
    ],
    winnerId: null,
    createdAt: 1700000000000,
  }
}

/** A stored record, decoded: records are written gzipped, a flush writes plain JSON. */
function readItem(id: string): Tournament & Record<string, unknown> {
  const raw = db.get(ITEM + id)
  const text = raw instanceof Uint8Array ? gunzipSync(raw).toString("utf8") : (raw as string)
  return JSON.parse(text)
}

function seed(...ids: string[]) {
  for (const id of ids) db.set(ITEM + id, JSON.stringify(tournament(id)))
  db.set(INDEX, JSON.stringify(ids))
}

beforeEach(() => {
  db.clear()
  legacy.clear()
  fail.get = null
  fail.set = null
  fail.keys = false
  fail.del = false
})

afterEach(() => {
  vi.clearAllMocks()
})

describe("loading", () => {
  it("returns the indexed tournaments, in the index's order", async () => {
    seed("b", "a")
    expect((await loadTournaments()).map((t) => t.id)).toEqual(["b", "a"])
  })

  it("returns an empty list on a fresh install", async () => {
    expect(await loadTournaments()).toEqual([])
  })
})

describe("a corrupt index no longer costs every tournament", () => {
  it("recovers the records by scanning keys when the index will not parse", async () => {
    seed("a", "b")
    db.set(INDEX, "{not json")

    const loaded = await loadTournaments()
    expect(loaded.map((t) => t.id).sort()).toEqual(["a", "b"])
  })

  it("recovers when the index is missing entirely but records remain", async () => {
    seed("a", "b")
    db.delete(INDEX)

    expect((await loadTournaments()).map((t) => t.id).sort()).toEqual(["a", "b"])
  })

  it("recovers when the index holds something that is not a list", async () => {
    seed("a")
    db.set(INDEX, JSON.stringify({ ids: ["a"] }))
    expect((await loadTournaments()).map((t) => t.id)).toEqual(["a"])
  })

  it("rewrites the index after a recovery, so it only happens once", async () => {
    seed("a", "b")
    db.set(INDEX, "{not json")
    await loadTournaments()
    expect(JSON.parse(db.get(INDEX) as string).sort()).toEqual(["a", "b"])
  })

  it("keeps a record the index had forgotten", async () => {
    seed("a")
    db.set(ITEM + "orphan", JSON.stringify(tournament("orphan")))
    const loaded = await loadTournaments()
    expect(loaded.map((t) => t.id)).toEqual(["a", "orphan"])
  })

  it("survives the index read itself throwing", async () => {
    seed("a")
    fail.get = INDEX
    expect((await loadTournaments()).map((t) => t.id)).toEqual(["a"])
  })

  it("returns an empty list, not a rejection, when the whole database is unreadable", async () => {
    seed("a", "b")
    fail.get = "*"
    fail.keys = true
    await expect(loadTournaments()).resolves.toEqual([])
  })

  it("returns an empty list when the key scan fails and there is no index", async () => {
    seed("a")
    db.delete(INDEX)
    fail.keys = true
    await expect(loadTournaments()).resolves.toEqual([])
  })
})

describe("one bad record does not take the others down", () => {
  it("skips a record whose JSON was cut off mid-write", async () => {
    seed("good", "truncated")
    db.set(ITEM + "truncated", '{"id":"truncated","name":"Cu')

    const loaded = await loadTournaments()
    expect(loaded.map((t) => t.id)).toEqual(["good"])
  })

  it("skips a record that parses but is not a tournament", async () => {
    seed("good", "junk")
    db.set(ITEM + "junk", JSON.stringify({ hello: "world" }))
    expect((await loadTournaments()).map((t) => t.id)).toEqual(["good"])
  })

  it("skips a record whose read throws", async () => {
    seed("good", "unreadable")
    fail.get = ITEM + "unreadable"
    expect((await loadTournaments()).map((t) => t.id)).toEqual(["good"])
  })

  it("skips an id the index names but no record exists for", async () => {
    seed("good")
    db.set(INDEX, JSON.stringify(["good", "ghost"]))
    expect((await loadTournaments()).map((t) => t.id)).toEqual(["good"])
  })

  it("drops the bad id from the index rather than asking for it again", async () => {
    seed("good", "junk")
    db.set(ITEM + "junk", "{{{")
    await loadTournaments()
    expect(JSON.parse(db.get(INDEX) as string)).toEqual(["good"])
  })

  it("repairs a record that is merely incomplete instead of dropping it", async () => {
    seed("good")
    // A save that lost its rounds array — previously fatal on first render.
    db.set(
      ITEM + "partial",
      JSON.stringify({ id: "partial", name: "Old", season: 1, format: "bracket" })
    )
    db.set(INDEX, JSON.stringify(["good", "partial"]))

    const loaded = await loadTournaments()
    expect(loaded.map((t) => t.id)).toEqual(["good", "partial"])
    expect(loaded[1].rounds).toEqual([])
    expect(loaded[1].teamIds).toEqual([])
  })

  it("loads a custom tournament and drops only the unusable phase", async () => {
    const custom = {
      ...tournament("custom"),
      format: "custom",
      rounds: [],
      phases: [
        {
          id: "p1",
          name: "Table",
          kind: "league",
          pos: { x: 0, y: 0 },
          status: "active",
          teamIds: ["a", "b"],
          config: { kind: "league", league: { legMode: "single" } },
          league: { matchdays: [], standings: [], legMode: "single" },
        },
        { id: "p2", name: "Broken", kind: "league", config: { kind: "knockout" } },
      ],
      phaseEdges: [{ id: "e1", fromPhaseId: "p1", toPhaseId: "p2", fromRank: 1, toRank: 2 }],
    }
    db.set(ITEM + "custom", JSON.stringify(custom))
    db.set(INDEX, JSON.stringify(["custom"]))

    const loaded = await loadTournaments()
    expect(loaded).toHaveLength(1)
    expect(loaded[0].phases?.map((p) => p.id)).toEqual(["p1"])
    expect(loaded[0].phaseEdges).toEqual([])
  })
})

describe("writing", () => {
  it("writes a tournament under its own key", async () => {
    await saveTournament(tournament("a"))
    expect(db.get(ITEM + "a")).toBeInstanceOf(Uint8Array)
    expect(readItem("a").id).toBe("a")
  })

  it("resolves rather than rejecting when the write is refused for quota", async () => {
    fail.set = "*"
    await expect(saveTournament(tournament("a"))).resolves.toBeUndefined()
    expect(db.has(ITEM + "a")).toBe(false)
  })

  it("keeps working after a refused write", async () => {
    fail.set = "*"
    await saveTournament(tournament("a"))
    fail.set = null
    await saveTournament(tournament("a"))
    expect(db.has(ITEM + "a")).toBe(true)
  })

  it("does not reject when the value cannot be stringified", async () => {
    const circular = tournament("a") as unknown as Record<string, unknown>
    circular.self = circular
    await expect(saveTournament(circular as unknown as Tournament)).resolves.toBeUndefined()
  })

  it("coalesces a burst of saves for the same tournament", async () => {
    const t = tournament("a")
    const first = saveTournament(t)
    expect(saveTournament(t)).toBe(first)
    await first
  })

  describe("debounce", () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })
    afterEach(async () => {
      flushPendingSaves()
      vi.useRealTimers()
    })

    const writes = () => vi.mocked(idb.set).mock.calls.filter(([k]) => String(k).startsWith(ITEM))

    it("does not write until the quiet period has passed", async () => {
      void saveTournament(tournament("a"))
      await vi.advanceTimersByTimeAsync(SAVE_DEBOUNCE_MS - 1)
      expect(writes()).toHaveLength(0)
      await vi.advanceTimersByTimeAsync(10)
      await vi.waitFor(() => expect(writes()).toHaveLength(1))
    })

    it("collapses a burst into one write of the latest state", async () => {
      const t = tournament("a", "first")
      void saveTournament(t)
      for (let i = 0; i < 10; i++) {
        await vi.advanceTimersByTimeAsync(SAVE_DEBOUNCE_MS / 2)
        t.name = `edit-${i}`
        void saveTournament(t)
      }
      await vi.advanceTimersByTimeAsync(SAVE_DEBOUNCE_MS + 10)
      await vi.waitFor(() => expect(writes()).toHaveLength(1))
      expect(readItem("a").name).toBe("edit-9")
    })

    it("still writes during a long continuous burst (max wait)", async () => {
      const t = tournament("a")
      void saveTournament(t)
      // Mutations arrive faster than the debounce for far longer than the max wait.
      const step = SAVE_DEBOUNCE_MS / 2
      for (let elapsed = 0; elapsed < SAVE_MAX_WAIT_MS * 2; elapsed += step) {
        await vi.advanceTimersByTimeAsync(step)
        void saveTournament(t)
      }
      // The record is really gzipped, which no fake clock drives.
      await vi.waitFor(() => expect(writes().length).toBeGreaterThanOrEqual(1))
    })

    it("debounces each tournament independently", async () => {
      void saveTournament(tournament("a"))
      void saveTournament(tournament("b"))
      await vi.advanceTimersByTimeAsync(SAVE_DEBOUNCE_MS + 10)
      await vi.waitFor(() => {
        expect(db.has(ITEM + "a")).toBe(true)
        expect(db.has(ITEM + "b")).toBe(true)
      })
    })

    it("flushPendingSaves writes immediately and resolves the promise", async () => {
      const p = saveTournament(tournament("a"))
      expect(writes()).toHaveLength(0)
      flushPendingSaves()
      expect(db.has(ITEM + "a")).toBe(true)
      await expect(p).resolves.toBeUndefined()
      // Nothing left queued: the timer must not write a second time.
      await vi.advanceTimersByTimeAsync(SAVE_DEBOUNCE_MS * 2)
      expect(writes()).toHaveLength(1)
    })

    it("a flush writes plain JSON at once; a write it overtook does not land on top", async () => {
      const old = saveTournament(tournament("a", "old"))
      await vi.advanceTimersByTimeAsync(SAVE_DEBOUNCE_MS + 10)
      // The "old" write is compressing now; a newer edit is flushed meanwhile.
      void saveTournament(tournament("a", "new"))
      flushPendingSaves()
      expect(typeof db.get(ITEM + "a")).toBe("string")
      await old // resolves once the overtaken write has finished compressing
      expect(readItem("a").name).toBe("new")
    })

    it("a delete drops a write that is still compressing", async () => {
      const p = saveTournament(tournament("a"))
      await vi.advanceTimersByTimeAsync(SAVE_DEBOUNCE_MS + 10)
      deleteTournamentRecord("a")
      await p
      expect(db.has(ITEM + "a")).toBe(false)
    })

    it("flushPendingSaves with nothing queued is a no-op", () => {
      expect(() => flushPendingSaves()).not.toThrow()
      expect(writes()).toHaveLength(0)
    })

    it("a delete cancels a queued save so the record is not resurrected", async () => {
      const p = saveTournament(tournament("a"))
      deleteTournamentRecord("a")
      await vi.advanceTimersByTimeAsync(SAVE_DEBOUNCE_MS * 2)
      await expect(p).resolves.toBeUndefined()
      expect(db.has(ITEM + "a")).toBe(false)
    })

    it("clearing everything cancels queued saves", async () => {
      void saveTournament(tournament("a"))
      await clearAllTournaments()
      await vi.advanceTimersByTimeAsync(SAVE_DEBOUNCE_MS * 2)
      expect(db.has(ITEM + "a")).toBe(false)
    })

    it("a save after a write starts a fresh debounce", async () => {
      void saveTournament(tournament("a", "one"))
      await vi.advanceTimersByTimeAsync(SAVE_DEBOUNCE_MS + 10)
      await vi.waitFor(() => expect(writes()).toHaveLength(1))
      void saveTournament(tournament("a", "two"))
      await vi.advanceTimersByTimeAsync(SAVE_DEBOUNCE_MS + 10)
      await vi.waitFor(() => expect(writes()).toHaveLength(2))
      expect(readItem("a").name).toBe("two")
    })

    it("a refused write during a flush does not throw", () => {
      fail.set = "*"
      void saveTournament(tournament("a"))
      expect(() => flushPendingSaves()).not.toThrow()
    })
  })

  it("swallows a failing index write", async () => {
    fail.set = INDEX
    expect(() => saveIndex(["a"])).not.toThrow()
  })

  it("swallows a failing delete", async () => {
    seed("a")
    fail.del = true
    expect(() => deleteTournamentRecord("a")).not.toThrow()
  })
})

describe("clearing and replacing", () => {
  it("clears every record, including one the index had lost", async () => {
    seed("a")
    db.set(ITEM + "orphan", JSON.stringify(tournament("orphan")))

    await clearAllTournaments()

    expect([...db.keys()].filter((k) => k.startsWith(ITEM))).toEqual([])
    expect(db.has(INDEX)).toBe(false)
  })

  it("replaces the whole list without leaving the old one behind", async () => {
    seed("old1", "old2")
    await replaceAllTournaments([tournament("new1")])

    expect([...db.keys()].filter((k) => k.startsWith(ITEM))).toEqual([ITEM + "new1"])
    expect(JSON.parse(db.get(INDEX) as string)).toEqual(["new1"])
    expect((await loadTournaments()).map((t) => t.id)).toEqual(["new1"])
  })

  it("keeps the old library when the new one is refused", async () => {
    seed("old1", "old2")
    legacy.set("teams", "old teams")
    fail.set = ITEM + "new1"

    await expect(
      replaceAllTournaments([tournament("new1")], { put: [["teams", "new teams"]] })
    ).rejects.toThrow()

    fail.set = null
    expect((await loadTournaments()).map((t) => t.id)).toEqual(["old1", "old2"])
    expect(legacy.get("teams")).toBe("old teams")
  })

  it("writes and removes the other keys along with the tournaments", async () => {
    legacy.set("players", "old players")
    await replaceAllTournaments([], { put: [["teams", "new teams"]], remove: ["players"] })
    expect(legacy.get("teams")).toBe("new teams")
    expect(legacy.has("players")).toBe(false)
  })

  it("writes nothing while frozen, so a reload cannot bring the old library back", async () => {
    seed("old")
    const unfreeze = freezeWrites()
    await replaceAllTournaments([tournament("new")])
    await saveTournamentNow(tournament("old"), { urgent: true })
    saveIndex(["old", "new"])
    unfreeze()
    expect((await loadTournaments()).map((t) => t.id)).toEqual(["new"])
  })
})

describe("saving on the way to the background", () => {
  it("writes plain JSON in the same tick, with no compression to wait for", async () => {
    const saving = saveTournamentNow(tournament("a"), { urgent: true })
    expect(idb.set).toHaveBeenCalledTimes(1)
    await expect(saving).resolves.toBe(true)
    expect(typeof db.get(ITEM + "a")).toBe("string")
  })
})

describe("records that will not open", () => {
  it("names them and leaves them on disk", async () => {
    seed("a", "b")
    db.set(ITEM + "b", "{ truncated")
    expect((await loadTournaments()).map((t) => t.id)).toEqual(["a"])
    expect(unreadableTournamentIds()).toEqual(["b"])
    expect(db.get(ITEM + "b")).toBe("{ truncated")
  })

  it("does not name an indexed id that simply has no record", async () => {
    seed("a")
    db.set(INDEX, JSON.stringify(["a", "gone"]))
    await loadTournaments()
    expect(unreadableTournamentIds()).toEqual([])
  })
})

describe("the legacy single-blob migration", () => {
  it("splits the old blob into one record per tournament", async () => {
    legacy.set(
      "tournament",
      JSON.stringify({ tournaments: [tournament("a"), tournament("b")], active: "a" })
    )

    const loaded = await loadTournaments()
    expect(loaded.map((t) => t.id)).toEqual(["a", "b"])
    expect(db.has(ITEM + "a")).toBe(true)
    expect(JSON.parse(db.get(INDEX) as string)).toEqual(["a", "b"])
  })

  it("keeps the selected tournament while shrinking the blob", async () => {
    legacy.set("tournament", JSON.stringify({ tournaments: [tournament("a")], active: "a" }))
    await loadTournaments()
    expect((await loadPersistedMeta()).active).toBe("a")
  })

  it("drops only the unusable entries of the old blob", async () => {
    legacy.set(
      "tournament",
      JSON.stringify({ tournaments: [tournament("a"), { id: "b" }, null, "x"] })
    )
    expect((await loadTournaments()).map((t) => t.id)).toEqual(["a"])
  })

  it("returns an empty list when the old blob will not parse", async () => {
    legacy.set("tournament", "{ truncated")
    await expect(loadTournaments()).resolves.toEqual([])
  })

  it("still returns the tournaments when writing the split records fails", async () => {
    legacy.set("tournament", JSON.stringify({ tournaments: [tournament("a")] }))
    fail.set = "*"
    await expect(loadTournaments()).resolves.toHaveLength(1)
  })

  it("keeps the old blob whole until every record is written", async () => {
    legacy.set("tournament", JSON.stringify({ tournaments: [tournament("a"), tournament("b")] }))
    fail.set = ITEM + "b"
    await loadTournaments()

    fail.set = null
    expect((await loadTournaments()).map((t) => t.id)).toEqual(["a", "b"])
  })

  it("reads meta as empty rather than throwing when the blob is broken", async () => {
    legacy.set("tournament", "not json")
    await expect(loadPersistedMeta()).resolves.toEqual({ active: null, statsMigrated: false })
  })
})
