import { createStore, get, set, del, promisifyRequest } from "idb-keyval"
import type { IStorage } from "pinia-plugin-persistedstate-2"

/**
 * Deletes and writes a set of keys in one transaction: all of it lands or none
 * of it does. For replacing the whole library, where a write refused half way
 * (a full disk, a killed app) must leave the old data standing.
 */
export async function commitRecords(
  remove: readonly string[],
  put: readonly (readonly [key: string, value: unknown])[]
): Promise<void> {
  // The database and store idb-keyval uses for its own get/set.
  const withStore = createStore("keyval-store", "keyval")
  await withStore("readwrite", (store) => {
    for (const key of remove) store.delete(key)
    for (const [key, value] of put) store.put(value, key)
    // Settles on the transaction, not on the requests: only that says it landed.
    return promisifyRequest(store.transaction)
  })
  // A copy left over from the localStorage days would come back as soon as the
  // key is missing from IndexedDB (see getItem).
  for (const key of [...remove, ...put.map(([k]) => k)]) localStorage.removeItem(key)
}

export const idbStorage: IStorage = {
  async getItem(key: string) {
    try {
      const existing = await get(key)
      if (existing !== undefined) return existing

      const legacy = localStorage.getItem(key)
      if (legacy === null) return undefined
      try {
        await set(key, legacy)
        localStorage.removeItem(key)
      } catch {}
      return legacy
    } catch {
      return localStorage.getItem(key) ?? undefined
    }
  },
  // `value` is usually a plain string, but our own `idleSerialize` (see
  // main.ts) hands back a Promise instead — it defers the actual
  // `JSON.stringify` to idle time so a match save doesn't stall on
  // stringifying the whole tournament history. Awaiting a plain string is
  // a no-op, so this stays correct either way.
  async setItem(key: string, value: string | Promise<string>) {
    const resolved = await value
    try {
      await set(key, resolved)
    } catch {
      localStorage.setItem(key, resolved)
    }
  },
  async removeItem(key: string) {
    try {
      await del(key)
    } catch {
      // ignore
    }
    localStorage.removeItem(key)
  },
}
