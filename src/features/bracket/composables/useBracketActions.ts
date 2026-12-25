import type { FixtureRef } from "@/domain"
import { useTournamentStore } from "@/data/tournament/store"

/** A tie of the bracket on screen, before it is said whose bracket that is. */
type Tie =
  | { kind: "knockout"; roundIdx: number; matchIdx: number; leg: 1 | 2 }
  | { kind: "third-place"; leg: 1 | 2 }

type ScoreArgs = [home: number, away: number, penHome?: number, penAway?: number]

/**
 * The store calls every bracket view needs, as a listener bag.
 *
 * Bind it with `v-bind="actions"` instead of re-declaring a dozen identical
 * `@set-result="…"` lines on each bracket, fixture list and fullscreen copy.
 *
 * `phaseId` is set when the bracket is a phase of a custom tournament; the
 * views themselves never need to know.
 */
export function useBracketActions(tournamentId: () => string, phaseId?: () => string | undefined) {
  const store = useTournamentStore()

  const at = (tie: Tie): FixtureRef => ({ ...tie, phaseId: phaseId?.() })
  const set = (tie: Tie, [home, away, penHome, penAway]: ScoreArgs) =>
    store.setResult(tournamentId(), at(tie), { home, away, penHome, penAway })
  const clear = (tie: Tie) => store.clearResult(tournamentId(), at(tie))

  const knockout = (roundIdx: number, matchIdx: number, leg: 1 | 2): Tie => ({
    kind: "knockout",
    roundIdx,
    matchIdx,
    leg,
  })
  const third = (leg: 1 | 2): Tie => ({ kind: "third-place", leg })

  return {
    onSetResult: (ri: number, mi: number, ...score: ScoreArgs) => set(knockout(ri, mi, 1), score),
    onSetLeg2Result: (ri: number, mi: number, ...score: ScoreArgs) =>
      set(knockout(ri, mi, 2), score),
    onSetThirdPlaceResult: (...score: ScoreArgs) => set(third(1), score),
    onSetThirdPlaceLeg2Result: (...score: ScoreArgs) => set(third(2), score),
    onClearResult: (ri: number, mi: number) => clear(knockout(ri, mi, 1)),
    onClearLeg2Result: (ri: number, mi: number) => clear(knockout(ri, mi, 2)),
    onClearThirdPlaceResult: () => clear(third(1)),
    onClearThirdPlaceLeg2Result: () => clear(third(2)),
  }
}
