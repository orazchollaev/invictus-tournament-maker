// Wiping or replacing the whole library, for "delete my data" and for restoring
// a backup.
import { toRaw } from "vue"
import { commitRecords } from "@/shared/lib/idbStorage"
import type { Tournament } from "@/domain/types/tournament"
import { encodeRecord, INDEX_KEY, itemKey, readIndex, recoverIdsFromKeys } from "./records"
import { dropAllWrites } from "./saveQueue"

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
  dropAllWrites()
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
