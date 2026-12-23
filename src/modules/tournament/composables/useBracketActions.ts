import { useTournamentStore } from "../store"

/**
 * The store calls every bracket view needs, as a listener bag.
 *
 * Bind it with `v-bind="actions"` instead of re-declaring a dozen identical
 * `@set-result="…"` lines on each bracket, fixture list and fullscreen copy.
 *
 * `phaseId` is what makes the bracket views work for the custom format without
 * any of them knowing about phases: a custom tournament's knockouts live inside
 * a phase, so the same events have to reach the phase actions instead of the
 * tournament's own. This is the one seam every bracket write goes through, so
 * it is the only place that has to choose.
 */
export function useBracketActions(tournamentId: () => string, phaseId?: () => string | undefined) {
  const store = useTournamentStore()
  const phase = () => phaseId?.()

  return {
    onSetResult: (ri: number, mi: number, h: number, a: number, ph?: number, pa?: number) => {
      const p = phase()
      if (p) store.setPhaseBracketResult(tournamentId(), p, ri, mi, h, a, ph, pa)
      else store.setResult(tournamentId(), ri, mi, h, a, ph, pa)
    },
    onSetLeg2Result: (ri: number, mi: number, h: number, a: number, ph?: number, pa?: number) => {
      const p = phase()
      if (p) store.setPhaseBracketLeg2Result(tournamentId(), p, ri, mi, h, a, ph, pa)
      else store.setLeg2Result(tournamentId(), ri, mi, h, a, ph, pa)
    },
    onSetThirdPlaceResult: (h: number, a: number, ph?: number, pa?: number) => {
      const p = phase()
      if (p) store.setPhaseThirdPlaceResult(tournamentId(), p, h, a, ph, pa)
      else store.setThirdPlaceResult(tournamentId(), h, a, ph, pa)
    },
    onSetThirdPlaceLeg2Result: (h: number, a: number, ph?: number, pa?: number) => {
      const p = phase()
      if (p) store.setPhaseThirdPlaceLeg2Result(tournamentId(), p, h, a, ph, pa)
      else store.setThirdPlaceLeg2Result(tournamentId(), h, a, ph, pa)
    },
    onClearResult: (ri: number, mi: number) => {
      const p = phase()
      if (p) store.clearPhaseBracketResult(tournamentId(), p, ri, mi)
      else store.clearResult(tournamentId(), ri, mi)
    },
    onClearLeg2Result: (ri: number, mi: number) => {
      const p = phase()
      if (p) store.clearPhaseBracketLeg2Result(tournamentId(), p, ri, mi)
      else store.clearLeg2Result(tournamentId(), ri, mi)
    },
    onClearThirdPlaceResult: () => {
      const p = phase()
      if (p) store.clearPhaseThirdPlaceResult(tournamentId(), p)
      else store.clearThirdPlaceResult(tournamentId())
    },
    onClearThirdPlaceLeg2Result: () => {
      const p = phase()
      if (p) store.clearPhaseThirdPlaceLeg2Result(tournamentId(), p)
      else store.clearThirdPlaceLeg2Result(tournamentId())
    },
  }
}
