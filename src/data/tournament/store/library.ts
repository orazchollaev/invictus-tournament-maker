// data/tournament/store/library.ts
//
// The list of tournaments and its life on disk: loading it at launch, writing
// records that were added or removed, and knowing which ones hold changes that
// are not saved yet.
import { nextTick, reactive, ref, watch } from "vue"
import type { Tournament } from "@/domain/types/tournament"
import { loadTournaments } from "@/data/tournament/persistence/load"
import { loadPersistedMeta, saveMeta } from "@/data/tournament/persistence/meta"
import {
  deleteTournamentRecord,
  saveIndex,
  saveTournament,
  saveTournamentNow,
} from "@/data/tournament/persistence/saveQueue"

export function useLibrary(onRemoved: (id: string) => void) {
  const tournaments = ref<Tournament[]>([])
  const active = ref<string | null>(null)
  /** Set once the pre-v2.2.0 archive has been stamped — see migrateLegacyMatchStats. */
  const statsMigrated = ref(false)

  /**
   * Whether it's safe to write. False while `hydrate()` is still loading —
   * without this guard, populating `tournaments.value` from storage would
   * immediately write every tournament straight back to where it just came
   * from, for no reason.
   */
  const hydrated = ref(false)

  /**
   * `tournaments` no longer goes through pinia-plugin-persistedstate-2 —
   * see persistence.ts for why. A shallow watcher on the list writes
   * tournaments being added or removed; edits to one mark it unsaved from
   * `mutate`, which every action runs through and which already knows
   * whether its patch changed anything.
   *
   * That used to be one deep watcher per tournament. A deep watcher re-walks
   * its whole object through the reactive proxies every time anything in it
   * changes — measured at ~75 ms per result in a 60-team league on a
   * desktop, after every single action — and the first walk turned every
   * stored match of every tournament into a proxy at launch.
   */
  const knownIds = new Set<string>()

  /**
   * Tournaments with changes that are not on disk. Edits are no longer written as
   * they happen: a big tournament costs a full serialise per write, and on a weak
   * Android WebView that is what runs it out of memory. The user saves from the
   * tournament page (`saveNow`) and is asked before leaving with unsaved changes.
   * A tournament being created or removed is still written at once, and every
   * unsaved one is written when the app goes to the background (see below).
   */
  const dirtyIds = reactive(new Set<string>())

  /**
   * Bumped each time an action changes a tournament. A view that aggregates a
   * whole tournament (player rankings, the participants table) reads this one
   * number to know when to recompute, and then reads the tournament raw --
   * through the proxies, the walk itself cost more than the arithmetic and
   * subscribed the view to every field of every match.
   */
  const revisions = reactive(new Map<string, number>())

  function revision(id: string): number {
    return revisions.get(id) ?? 0
  }

  // Watching `tournaments` (a ref) directly only fires when `.value` is
  // *reassigned* — never on `.push()`/`.splice()`, which is how every
  // create/delete in this store actually mutates it. A tournament being
  // added or removed silently missed this watcher entirely. Watching a
  // getter that reads each id instead ties the trigger to the one thing
  // that actually needs to be caught: the *set* of tournaments changing.
  // It also stays cheap and leaves content changes to `mutate`, which is
  // what `deep: true` here would have muddled.
  watch(
    () => tournaments.value.map((t) => t.id),
    () => {
      const list = tournaments.value
      const liveIds = new Set(list.map((t) => t.id))
      for (const id of knownIds) {
        if (!liveIds.has(id)) {
          knownIds.delete(id)
          dirtyIds.delete(id)
          onRemoved(id)
          if (hydrated.value) deleteTournamentRecord(id)
        }
      }
      for (const t of list) {
        if (!knownIds.has(t.id)) {
          knownIds.add(t.id)
          if (hydrated.value) void saveTournament(t)
        }
      }
      if (hydrated.value) saveIndex(list.map((t) => t.id))
    },
    { immediate: true }
  )

  /** Write one tournament to disk now. False if the write failed (it stays unsaved). */
  async function saveNow(id: string, opts?: { urgent?: boolean }): Promise<boolean> {
    const t = tournaments.value.find((x) => x.id === id)
    if (!t) return false
    // Cleared first: an edit landing while the write is in flight marks it again.
    dirtyIds.delete(id)
    const ok = await saveTournamentNow(t, opts)
    if (!ok) dirtyIds.add(id)
    return ok
  }

  function hasUnsaved(id: string): boolean {
    return dirtyIds.has(id)
  }

  // Android kills a backgrounded app without warning, and anything not yet
  // saved by hand would go with it — every result since the last Save. One
  // full write per unsaved tournament at the moment the app is hidden is the
  // cost the per-edit writes were dropped to avoid, paid once instead of on
  // every result.
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "hidden") return
      for (const id of [...dirtyIds]) void saveNow(id, { urgent: true })
    })
  }

  /**
   * Loads every tournament from its own record. Runs once, before mount
   * — see main.ts. A storage failure here used to be fatal for the whole
   * app (an unawaited rejection meant `app.mount` never ran, i.e. a
   * permanent blank screen) — starting empty is a far smaller loss than
   * that, and whatever else is on disk stays untouched for a later,
   * working launch to pick up.
   */
  async function hydrate() {
    // Must run before loadTournaments(): the first-run migration below
    // reads this same legacy key and then shrinks it, so active/statsMigrated
    // have to be read out of it first or they're lost.
    try {
      const meta = await loadPersistedMeta()
      active.value = meta.active
      statsMigrated.value = meta.statsMigrated
    } catch {}
    try {
      tournaments.value = await loadTournaments()
    } catch {
      tournaments.value = []
    }
    // Let the watcher above finish its "a whole new list arrived" pass
    // (which only sets up per-item watchers while `hydrated` is still
    // false) before allowing writes.
    await nextTick()
    hydrated.value = true
  }

  // Persisted by hand, not through pinia-plugin-persistedstate-2: that
  // plugin's $subscribe watches the *whole* store state with
  // `{ deep: true }` regardless of `includePaths` (Pinia's own
  // implementation, not something includePaths can narrow) — so every
  // match save was deep-traversing every loaded tournament just to persist
  // these two small fields. A shallow watch on the two refs themselves
  // never touches `tournaments` at all.
  watch([active, statsMigrated], ([a, s]) => {
    if (hydrated.value) saveMeta(a, s)
  })

  /** An action changed this tournament: views recompute, and it is unsaved. */
  function touch(id: string) {
    revisions.set(id, revision(id) + 1)
    if (hydrated.value) dirtyIds.add(id)
  }

  /** The same for a change that is written straight away instead of on Save. */
  function touchAndSave(id: string) {
    revisions.set(id, revision(id) + 1)
    if (hydrated.value) void saveNow(id)
  }

  return {
    tournaments,
    active,
    statsMigrated,
    revision,
    hydrate,
    saveNow,
    hasUnsaved,
    touch,
    touchAndSave,
  }
}
