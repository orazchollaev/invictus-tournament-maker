// How the library sits in IndexedDB: one record per tournament, an index with
// their order, and the key the app used before that. Reading only; every write
// of a tournament goes through ./saveQueue.ts.
import { get, keys } from "idb-keyval"
import { gzipCompress, gzipDecompress, isGzip } from "@/shared/lib/gzip"

const ITEM_PREFIX = "tournament:item:"
export const INDEX_KEY = "tournament:index"
/** Pre-refactor key: pinia-plugin-persistedstate-2's whole-store blob. */
export const LEGACY_KEY = "tournament"

export function itemKey(id: string): string {
  return `${ITEM_PREFIX}${id}`
}

/**
 * Records are stored gzipped (packed reports compress about 4:1). A plain JSON
 * string — every record written before this, or by a flush — still reads.
 */
export async function encodeRecord(json: string): Promise<string | Uint8Array> {
  if (typeof CompressionStream !== "function") return json
  try {
    return new Uint8Array(await gzipCompress(json))
  } catch {
    return json
  }
}

export async function decodeRecord(raw: unknown): Promise<unknown> {
  if (raw instanceof ArrayBuffer) raw = new Uint8Array(raw)
  if (raw instanceof Uint8Array && isGzip(raw)) return gzipDecompress(raw)
  return raw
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
export async function recoverIdsFromKeys(): Promise<string[]> {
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
export async function readIndex(): Promise<string[] | null> {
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
