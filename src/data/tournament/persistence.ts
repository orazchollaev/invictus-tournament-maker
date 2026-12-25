import { toRaw } from "vue"
import { get, set, del, keys } from "idb-keyval"
import { commitRecords, idbStorage } from "@/shared/lib/idbStorage"
import { recordError } from "@/shared/lib/crashlytics"
import { gzipCompress, gzipDecompress, isGzip } from "@/shared/lib/gzip"
import type { Tournament } from "@/domain/types/tournament"
import { parseStoredTournament } from "./tournamentSchema"
import { repackedResultCount } from "@/data/tournament/schema/fixtures"

const ITEM_PREFIX = "tournament:item:"
const INDEX_KEY = "tournament:index"
/** Pre-refactor key: pinia-plugin-persistedstate-2's whole-store blob. */
const LEGACY_KEY = "tournament"

function itemKey(id: string): string {
  return `${ITEM_PREFIX}${id}`
}

/**
 * How long a tournament must sit untouched before it is written. A simulation
 * run or a score edit fires dozens of mutations in a burst; without this each
 * burst still cost a full `JSON.stringify` of the tournament per idle slot.
 */
export const SAVE_DEBOUNCE_MS = 400
/** A tournament that keeps mutating still gets written at least this often. */
export const SAVE_MAX_WAIT_MS = 3000

interface PendingSave {
  tournament: Tournament
  promise: Promise<void>
  resolve: () => void
  timer: ReturnType<typeof setTimeout> | undefined
  startedAt: number
}

/** Debounced (trailing, with a max wait) and coalesced per tournament id. */
const scheduled = new Map<string, PendingSave>()
/** Per tournament, the number of the latest write started (see writeTournament). */
const writeGen = new Map<string, number>()

/** Set while the library on disk is being replaced (see freezeWrites). */
let frozen = false

/**
 * Stops every tournament write until the returned function is called.
 *
 * Restoring a backup or clearing the data ends in a page reload, and a reload
 * hides the page, which is exactly when unsaved tournaments are written. Without
 * this the old ones landed next to the data that had just replaced them.
 */
export function freezeWrites(): () => void {
  frozen = true
  return () => {
    frozen = false
  }
}

function idle(run: () => void): void {
  if (typeof requestIdleCallback === "function") requestIdleCallback(run, { timeout: 500 })
  else setTimeout(run, 0)
}

/**
 * Serialise and store one tournament. Both halves can fail for reasons that
 * are not this tournament's fault: a storage quota that has just run out, a
 * private-mode database that refuses writes, a structure too deep to
 * stringify. An unhandled rejection here surfaced as a console error and
 * nothing else, and on the next launch as a record that was half a save
 * behind. Swallowing it keeps the app running on the state it already has in
 * memory; the next save attempt is one mutation away.
 */
function writeTournament(t: Tournament, compress = true): Promise<void> {
  if (frozen) return Promise.resolve()
  try {
    // t is a Pinia-reactive proxy; JSON.stringify walks every property of
    // every nested match/group/team through the Proxy's get trap, which
    // gets very slow on a large tournament (hundreds of teams, thousands
    // of matches). toRaw hands stringify the plain underlying object
    // instead, so the walk is a normal property read the whole way down.
    const json = JSON.stringify(toRaw(t))
    const key = itemKey(t.id)
    const gen = (writeGen.get(t.id) ?? 0) + 1
    writeGen.set(t.id, gen)
    // A flush on the way to the background writes the plain string at once:
    // there may be no time left for the compression to finish. A compressed
    // write that a newer one overtook while it was compressing is dropped, so
    // older state never lands on top of newer.
    const write = compress
      ? encodeRecord(json).then((v) => (writeGen.get(t.id) === gen ? set(key, v) : undefined))
      : set(key, json)
    return Promise.resolve(write).catch(() => {})
  } catch {
    return Promise.resolve()
  }
}

/**
 * Records are stored gzipped (packed reports compress about 4:1). A plain JSON
 * string — every record written before this, or by a flush — still reads.
 */
async function encodeRecord(json: string): Promise<string | Uint8Array> {
  if (typeof CompressionStream !== "function") return json
  try {
    return new Uint8Array(await gzipCompress(json))
  } catch {
    return json
  }
}

async function decodeRecord(raw: unknown): Promise<unknown> {
  if (raw instanceof ArrayBuffer) raw = new Uint8Array(raw)
  if (raw instanceof Uint8Array && isGzip(raw)) return gzipDecompress(raw)
  return raw
}

/**
 * Start the write for a pending save. `immediate` skips the idle wait — used
 * when the app is going to the background and there may be no later slot.
 */
function firePending(id: string, immediate: boolean): void {
  const pending = scheduled.get(id)
  if (!pending) return
  clearTimeout(pending.timer)
  scheduled.delete(id)
  const finish = () => {
    // The tournament is read now, not when the save was requested, so a
    // mutation that landed while this was queued is the one actually written.
    void writeTournament(pending.tournament, !immediate).then(pending.resolve)
  }
  if (immediate) finish()
  else idle(finish)
}

/** Write one tournament's record, after a short quiet period. Bursts collapse into the latest value only. */
export function saveTournament(t: Tournament): Promise<void> {
  const existing = scheduled.get(t.id)
  if (existing) {
    existing.tournament = t
    // Push the write back while mutations keep arriving, but never past the
    // max wait: a long continuous run must not leave the disk arbitrarily stale.
    if (Date.now() - existing.startedAt < SAVE_MAX_WAIT_MS) {
      clearTimeout(existing.timer)
      existing.timer = setTimeout(() => firePending(t.id, false), SAVE_DEBOUNCE_MS)
    }
    return existing.promise
  }

  let resolve!: () => void
  const promise = new Promise<void>((r) => {
    resolve = r
  })
  scheduled.set(t.id, {
    tournament: t,
    promise,
    resolve,
    startedAt: Date.now(),
    timer: setTimeout(() => firePending(t.id, false), SAVE_DEBOUNCE_MS),
  })
  return promise
}

/**
 * Write one tournament right now and say whether it landed. This is what the Save
 * button calls: edits to a tournament are not written on their own (see the store),
 * so the user needs to know the write really happened. Cancels a queued write for the
 * same id, which this one supersedes.
 *
 * `urgent` is for the app going to the background: the record is written as plain
 * JSON, because Android may end the process before a compression finishes. The next
 * ordinary save compresses it again.
 */
export async function saveTournamentNow(
  t: Tournament,
  { urgent = false }: { urgent?: boolean } = {}
): Promise<boolean> {
  if (frozen) return true
  cancelPendingSaves([t.id])
  try {
    // Stringified before the first await: what is written is what was on screen.
    const json = JSON.stringify(toRaw(t))
    const gen = (writeGen.get(t.id) ?? 0) + 1
    writeGen.set(t.id, gen)
    if (urgent) {
      // Started in this same tick: nothing may stand between the event and the write.
      await set(itemKey(t.id), json)
      return true
    }
    const value = await encodeRecord(json)
    // Overtaken while compressing: the newer write is the one that stands.
    if (writeGen.get(t.id) === gen) await set(itemKey(t.id), value)
    return true
  } catch {
    return false
  }
}

/** Write everything still waiting out its debounce, right now. Call when the app is hidden. */
export function flushPendingSaves(): void {
  for (const id of [...scheduled.keys()]) firePending(id, true)
}

/** Drop queued writes without performing them (their promises still resolve). */
function cancelPendingSaves(ids?: string[]): void {
  for (const id of ids ?? [...scheduled.keys()]) {
    const pending = scheduled.get(id)
    if (!pending) continue
    clearTimeout(pending.timer)
    scheduled.delete(id)
    pending.resolve()
  }
}

// A debounce means the newest edits can exist only in memory for a moment.
// Android may kill a backgrounded WebView without any later idle slot, so the
// queue is flushed the instant the page is hidden.
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushPendingSaves()
  })
  window.addEventListener("pagehide", flushPendingSaves)
}

export function deleteTournamentRecord(id: string): void {
  cancelPendingSaves([id])
  // A write still compressing must not resurrect the record.
  writeGen.delete(id)
  void del(itemKey(id))
}

export function saveIndex(ids: string[]): void {
  if (frozen) return
  void set(INDEX_KEY, JSON.stringify(ids))
}

/**
 * Every tournament id the database actually holds a record for, read off the
 * keys themselves rather than the index.
 *
 * The index is a convenience — it keeps the user's ordering and saves a key
 * scan — but it is also a single point of failure: one unparseable index and
 * every tournament on disk becomes invisible, which is exactly the launch this
 * used to produce. This is the way back from that.
 */
async function recoverIdsFromKeys(): Promise<string[]> {
  try {
    const all = await keys()
    return all
      .filter((k): k is string => typeof k === "string" && k.startsWith(ITEM_PREFIX))
      .map((k) => k.slice(ITEM_PREFIX.length))
      .filter((id) => id.length > 0)
  } catch {
    return []
  }
}

/** The stored index, or null when there is none to read. Never throws. */
async function readIndex(): Promise<string[] | null> {
  let rawIndex: unknown
  try {
    rawIndex = await get(INDEX_KEY)
  } catch {
    // The read itself failed (a blocked or upgrading database), which says
    // nothing about the records — fall through to the key scan.
    return null
  }
  if (rawIndex === undefined) return null
  if (Array.isArray(rawIndex)) return rawIndex.filter((id): id is string => typeof id === "string")
  if (typeof rawIndex !== "string") return null
  try {
    const parsed = JSON.parse(rawIndex)
    if (!Array.isArray(parsed)) return null
    return parsed.filter((id): id is string => typeof id === "string")
  } catch {
    return null
  }
}

/** Records the last load found on disk but could not turn into a tournament. */
const unreadable = new Set<string>()

/**
 * Ids whose record is still on disk but would not open. They are left where they
 * are, so a later version may still read them; the user is told instead of finding
 * a shorter list (see app/composables/useUnreadableNotice.ts).
 */
export function unreadableTournamentIds(): string[] {
  return [...unreadable]
}

function markUnreadable(id: string, error: unknown): null {
  unreadable.add(id)
  void recordError("tournament:unreadable", error)
  return null
}

async function loadFromItems(): Promise<Tournament[] | null> {
  const indexed = await readIndex()
  const recovered = await recoverIdsFromKeys()
  // Nothing indexed and no records: a first run, so the legacy migration below
  // gets its turn. Only that combination means "no per-record storage yet".
  if (indexed === null && recovered.length === 0) return null

  // The index leads, because it carries the order the user sees. Anything the
  // key scan turns up that the index has lost is appended rather than dropped:
  // a record whose index entry never landed is still the user's tournament.
  const ids = indexed ? [...indexed] : []
  const seen = new Set(ids)
  for (const id of recovered) {
    if (!seen.has(id)) {
      seen.add(id)
      ids.push(id)
    }
  }

  unreadable.clear()
  const items = await Promise.all(
    ids.map(async (id) => {
      try {
        const raw = await decodeRecord(await get(itemKey(id)))
        if (raw === undefined) return null
        // Parsed *and* checked: valid JSON is not the same as a usable
        // tournament, and it was the second gap that emptied the screen.
        // See tournamentSchema.ts.
        const before = repackedResultCount()
        const parsed = parseStoredTournament(raw)
        if (!parsed) return markUnreadable(id, "record does not parse")
        // The record on disk still holds unpacked reports (~6 KB a match).
        // Rewrite it once, packed, so it is small on disk from now on too.
        if (repackedResultCount() !== before) void writeTournament(parsed)
        return parsed
      } catch (error) {
        // One corrupted record (bad JSON, a storage read error) used to be
        // fatal for every tournament, not just this one — Promise.all
        // rejects on the first failure. Losing one tournament to bad data
        // is recoverable; losing the whole list on every launch isn't.
        return markUnreadable(id, error)
      }
    })
  )
  const loaded = items.filter((t): t is Tournament => t !== null)

  // Put the index back in agreement with what actually loaded, so a recovery
  // only has to happen once and a dropped record stops being asked for.
  const loadedIds = loaded.map((t) => t.id)
  if (!indexed || indexed.join("|") !== loadedIds.join("|")) saveIndex(loadedIds)
  return loaded
}

/**
 * One-time upgrade: the old single-blob key held `{ tournaments: [...] }`
 * (via pinia-plugin-persistedstate-2). Split it into per-id records so
 * every save afterward only touches the one tournament that changed.
 */
async function migrateFromLegacyBlob(): Promise<Tournament[]> {
  const raw = await idbStorage.getItem(LEGACY_KEY)
  if (!raw) return []
  let tournaments: Tournament[] = []
  let legacyState: { active?: unknown; statsMigrated?: unknown } = {}
  try {
    const parsed = JSON.parse(raw)
    // Checked on the way in, not just parsed: the blob is the oldest data the
    // app has and the most likely to predate a field something now reads.
    tournaments = (Array.isArray(parsed?.tournaments) ? parsed.tournaments : [])
      .map(parseStoredTournament)
      .filter((t: Tournament | null): t is Tournament => t !== null)
    legacyState = { active: parsed?.active, statsMigrated: parsed?.statsMigrated }
  } catch {
    return []
  }
  // `active`/`statsMigrated` still live under this same key, so the blob is
  // *shrunk* to those two fields rather than deleted: nothing is guaranteed to
  // rewrite them before the app is closed, and the user's selected tournament
  // would go with them.
  //
  // One transaction, because the blob is the only copy until the records exist:
  // shrinking it after a refused record write lost that tournament for good. A
  // refusal now changes nothing on disk. The tournaments are already in hand and
  // returned either way, and the split runs again on the next launch.
  await commitRecords(
    [],
    [
      ...tournaments.map((t) => [itemKey(t.id), JSON.stringify(toRaw(t))] as const),
      [INDEX_KEY, JSON.stringify(tournaments.map((t) => t.id))],
      [LEGACY_KEY, JSON.stringify(legacyState)],
    ]
  ).catch((error) => void recordError("tournament:migrate", error))
  return tournaments
}

/**
 * Load every tournament, migrating the legacy blob the first time this runs.
 *
 * Resolves to a list in every case, including total storage failure. The store
 * guards its own call as well, but a rejection escaping this far once meant the
 * app never mounted, so it does not get to escape.
 */
export async function loadTournaments(): Promise<Tournament[]> {
  try {
    const fromItems = await loadFromItems()
    if (fromItems) return fromItems
  } catch {
    return []
  }
  try {
    return await migrateFromLegacyBlob()
  } catch {
    return []
  }
}

/**
 * `active`/`statsMigrated` used to be persisted by pinia-plugin-persistedstate-2's
 * `$subscribe`, but that subscribes with `{ deep: true }` on the *whole* store
 * state regardless of `includePaths` — meaning every match save deep-traversed
 * every loaded tournament just to persist these two small fields. Read/written
 * by hand instead, from the same legacy key, so no migration is needed.
 */
export async function loadPersistedMeta(): Promise<{
  active: string | null
  statsMigrated: boolean
}> {
  try {
    const raw = await idbStorage.getItem(LEGACY_KEY)
    if (!raw) return { active: null, statsMigrated: false }
    const parsed = JSON.parse(raw)
    return { active: parsed?.active ?? null, statsMigrated: !!parsed?.statsMigrated }
  } catch {
    return { active: null, statsMigrated: false }
  }
}

export function saveMeta(active: string | null, statsMigrated: boolean): void {
  if (frozen) return
  void idbStorage.setItem(LEGACY_KEY, JSON.stringify({ active, statsMigrated }))
}

/**
 * Every id a delete-everything pass has to visit. The key scan is included
 * because a record the index has lost would otherwise survive the wipe and
 * come back on the next launch.
 */
async function currentIds(): Promise<string[]> {
  const indexed = (await readIndex()) ?? []
  const recovered = await recoverIdsFromKeys()
  return [...new Set([...indexed, ...recovered])]
}

/** Other keys to delete or write together with the tournaments. */
export interface LibraryExtras {
  remove?: readonly string[]
  put?: readonly (readonly [key: string, value: unknown])[]
}

/**
 * Wipe every tournament record and the index, plus any other keys named. The
 * records live one per tournament, so clearing has to visit each of them too, or
 * every tournament comes right back on the next launch.
 */
export async function clearAllTournaments(extras: LibraryExtras = {}): Promise<void> {
  // A queued save would otherwise land after the clear and resurrect a record.
  cancelPendingSaves()
  writeGen.clear()
  const ids = await currentIds()
  await commitRecords([...ids.map(itemKey), INDEX_KEY, ...(extras.remove ?? [])], extras.put ?? [])
}

/**
 * Replace the whole tournament list at once, for restoring a backup. The old
 * records go and the new ones arrive in a single transaction, together with the
 * other keys the backup carries: a restore that failed half way used to have
 * deleted the old library already.
 */
export async function replaceAllTournaments(
  tournaments: Tournament[],
  extras: LibraryExtras = {}
): Promise<void> {
  // Encoded before anything is touched, so a failure here costs nothing.
  const records = await Promise.all(
    tournaments.map(
      async (t) => [itemKey(t.id), await encodeRecord(JSON.stringify(toRaw(t)))] as const
    )
  )
  await clearAllTournaments({
    remove: extras.remove,
    put: [
      ...records,
      [INDEX_KEY, JSON.stringify(tournaments.map((t) => t.id))],
      ...(extras.put ?? []),
    ],
  })
}
