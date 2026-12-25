// Reading the library at launch, and reporting what could not be read.
import { toRaw } from "vue"
import { get } from "idb-keyval"
import { commitRecords, idbStorage } from "@/shared/lib/idbStorage"
import { recordError } from "@/shared/lib/crashlytics"
import type { Tournament } from "@/domain/types/tournament"
import { parseStoredTournament } from "@/data/tournament/tournamentSchema"
import { repackedResultCount } from "@/data/tournament/schema/fixtures"
import {
  decodeRecord,
  INDEX_KEY,
  itemKey,
  LEGACY_KEY,
  readIndex,
  recoverIdsFromKeys,
} from "./records"
import { saveIndex, writeTournament } from "./saveQueue"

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
