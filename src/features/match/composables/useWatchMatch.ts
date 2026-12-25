import { computed, shallowRef } from "vue"
import { statsOf, type WatchedMatch } from "@/domain"
import type { MatchResult, MatchStats } from "@/domain/types/tournament"
import { watchedFrom, type MatchContext, type MatchFixture } from "./useMatchContext"

interface LiveWindow {
  stats: MatchStats
  hasExtraTime: boolean
  /** What the window hands back at the final whistle. Null for a replay. */
  watched: WatchedMatch | null
}

/** Watching the fixture play out: a new match rolled now, or the saved one again. */
export function useWatchMatch(
  fixture: MatchFixture & { result: MatchResult | null | undefined; canSimulate?: boolean },
  { rollTie, statsFor }: MatchContext
) {
  /** What the live window is showing; null while it is closed. */
  const live = shallowRef<LiveWindow | null>(null)

  const canWatch = computed(
    () =>
      !!fixture.canSimulate &&
      !fixture.result &&
      !!fixture.matchId &&
      !!fixture.homeTeam &&
      !!fixture.awayTeam
  )
  const canReplay = computed(() => !!fixture.result?.stats)

  function watchNew() {
    if (!fixture.homeTeam || !fixture.awayTeam) return
    const decision = rollTie()
    const stats = statsFor(decision)
    live.value = {
      stats,
      hasExtraTime: !!decision.result.ft,
      watched: { ...watchedFrom(decision), stats },
    }
  }

  /** A match already on record plays back from its own events — nothing is rolled. */
  function replay() {
    const stats = statsOf(fixture.result)
    if (stats) live.value = { stats, hasExtraTime: !!fixture.result?.ft, watched: null }
  }

  /** Closes the window and returns the match that was watched, if it was a new one. */
  function closeLive(): WatchedMatch | null {
    const watched = live.value?.watched ?? null
    live.value = null
    return watched
  }

  return { live, canWatch, canReplay, watchNew, replay, closeLive }
}
