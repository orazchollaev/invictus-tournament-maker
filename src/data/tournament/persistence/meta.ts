// The two small things kept beside the tournaments: which one is open, and
// whether old match reports have been moved.
import { idbStorage } from "@/shared/lib/idbStorage"
import { LEGACY_KEY } from "./records"
import { areWritesFrozen } from "./saveQueue"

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
  if (areWritesFrozen()) return
  void idbStorage.setItem(LEGACY_KEY, JSON.stringify({ active, statsMigrated }))
}
