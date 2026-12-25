// Writing tournaments: held back while they keep changing, written when the app
// goes to the background, and stopped while the library itself is being replaced.
import { toRaw } from "vue"
import { del, set } from "idb-keyval"
import type { Tournament } from "@/domain/types/tournament"
import { encodeRecord, INDEX_KEY, itemKey } from "./records"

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

/** For the other writers of the library's keys, which stop with this one. */
export function areWritesFrozen(): boolean {
  return frozen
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
export function writeTournament(t: Tournament, compress = true): Promise<void> {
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

/** Forgets every write queued or under way, so none lands on a library that was cleared. */
export function dropAllWrites(): void {
  cancelPendingSaves()
  writeGen.clear()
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

// A debounce means the newest edits can exist only in memory for a moment.
// Android may kill a backgrounded WebView without any later idle slot, so the
// queue is flushed the instant the page is hidden.
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushPendingSaves()
  })
  window.addEventListener("pagehide", flushPendingSaves)
}
