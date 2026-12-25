import { computed, nextTick, ref, watch } from "vue"
import {
  dropWatchedMatch,
  isAggregateLevel,
  pendingKey,
  stashWatchedMatch,
  type WatchedMatch,
} from "@/domain"
import type { MatchResult } from "@/domain/types/tournament"
import type { MatchFixture } from "./useMatchContext"

type ScoredFixture = MatchFixture & { result: MatchResult | null | undefined }

/**
 * The digits in the score window, and the shootout that appears under them once
 * a tie that needs a winner is level.
 */
export function useScoreFields(fixture: ScoredFixture) {
  const home = ref(0)
  const away = ref(0)
  const penHome = ref(0)
  const penAway = ref(0)
  /** The shootout is on show. It waits for a first press of Save on a level score. */
  const pensRevealed = ref(false)

  /** Level check — on aggregate when aggregateOffset is set, else on this leg alone. */
  function isLevel(h: number, a: number): boolean {
    return isAggregateLevel(h, a, fixture.aggregateOffset)
  }

  watch(
    () => fixture.result,
    (r) => {
      home.value = r?.home ?? 0
      away.value = r?.away ?? 0
      penHome.value = r?.penHome ?? 0
      penAway.value = r?.penAway ?? 0
      pensRevealed.value = !!(fixture.requiresWinner && r && isLevel(r.home, r.away))
    },
    { immediate: true }
  )

  watch([home, away], () => {
    pensRevealed.value = false
  })

  const isDraw = computed(() => isLevel(home.value, away.value))
  const showPens = computed(() => !!fixture.requiresWinner && isDraw.value && pensRevealed.value)
  const pensTied = computed(() => showPens.value && penHome.value === penAway.value)
  /** Level, and nobody has been asked for the shootout yet. */
  const needsPens = computed(() => !!fixture.requiresWinner && isDraw.value && !pensRevealed.value)

  function revealPens() {
    pensRevealed.value = true
  }

  /** The score as typed, with its shootout when there is one. */
  function current(): MatchResult {
    return {
      home: home.value,
      away: away.value,
      ...(showPens.value ? { penHome: penHome.value, penAway: penAway.value } : {}),
    }
  }

  // ─── What Save cannot carry ──────────────────────────────────────
  const stashKey = () => fixture.matchId && pendingKey(fixture.matchId, fixture.leg ?? 1)

  /** Put a played-out match into the fields, and stash its report for the sweep after Save. */
  function fill(watched: WatchedMatch) {
    home.value = watched.home
    away.value = watched.away
    if (watched.penHome !== undefined && watched.penAway !== undefined) {
      penHome.value = watched.penHome
      penAway.value = watched.penAway
    }
    const key = stashKey()
    if (key && (watched.ft || watched.stats || watched.reds)) stashWatchedMatch(key, watched)
    // The [home, away] watcher above clears pensRevealed on every score change
    // (including this one) to force a Save press before showing the shootout —
    // override it after that flush, since this match already decided the
    // shootout and there is nothing left to reveal on Save.
    const decided = watched.penHome !== undefined
    void nextTick(() => {
      pensRevealed.value = decided
    })
  }

  /** Forget a report nobody saved. */
  function dropStash() {
    const key = stashKey()
    if (key) dropWatchedMatch(key)
  }

  return {
    home,
    away,
    penHome,
    penAway,
    showPens,
    pensTied,
    needsPens,
    revealPens,
    current,
    fill,
    dropStash,
  }
}

export type ScoreFields = ReturnType<typeof useScoreFields>
