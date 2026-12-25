// modules/tournament/store/phaseKnockouts.ts
//
// Results and simulation in a custom tournament's knockout and play-off phases.
import type { MatchResult } from "@/domain/types/tournament"
import {
  clearKnockoutLeg2,
  clearKnockoutResult,
  commitKnockoutResult,
  decideLeg2Result,
  hasTieFrom,
  knockoutHostOf,
  setKnockoutLeg2,
  simulateKnockoutAll,
  simulateKnockoutLeg1,
  simulateKnockoutLeg2,
  simulateKnockoutRound,
  simulateKnockoutTie,
  simulateMatch,
  simulateThirdPlaceTie,
  tournamentAdjustments,
} from "@/domain"
import type { WithPhase } from "./phaseContext"

export function usePhaseKnockoutActions(withPhase: WithPhase) {
  // ─── Knockout phases ───────────────────────────────────────────

  function result(home: number, away: number, penHome?: number, penAway?: number): MatchResult {
    return {
      home,
      away,
      ...(penHome !== undefined && penAway !== undefined ? { penHome, penAway } : {}),
    }
  }

  function setPhaseBracketResult(
    tournamentId: string,
    phaseId: string,
    roundIdx: number,
    matchIdx: number,
    home: number,
    away: number,
    penHome?: number,
    penAway?: number
  ) {
    withPhase(tournamentId, phaseId, (phase, _t, teams) => {
      if (!phase.rounds) return
      commitKnockoutResult(
        knockoutHostOf(phase),
        roundIdx,
        matchIdx,
        result(home, away, penHome, penAway),
        teams
      )
    })
  }

  function setPhaseBracketLeg2Result(
    tournamentId: string,
    phaseId: string,
    roundIdx: number,
    matchIdx: number,
    home: number,
    away: number,
    penHome?: number,
    penAway?: number
  ) {
    withPhase(tournamentId, phaseId, (phase, _t, teams) => {
      if (!phase.rounds) return
      setKnockoutLeg2(
        knockoutHostOf(phase),
        roundIdx,
        matchIdx,
        result(home, away, penHome, penAway),
        teams
      )
    })
  }

  function clearPhaseBracketResult(
    tournamentId: string,
    phaseId: string,
    roundIdx: number,
    matchIdx: number
  ) {
    withPhase(tournamentId, phaseId, (phase, _t, teams) => {
      if (!phase.rounds) return
      clearKnockoutResult(knockoutHostOf(phase), roundIdx, matchIdx, teams)
    })
  }

  function clearPhaseBracketLeg2Result(
    tournamentId: string,
    phaseId: string,
    roundIdx: number,
    matchIdx: number
  ) {
    withPhase(tournamentId, phaseId, (phase, _t, teams) => {
      if (!phase.rounds) return
      clearKnockoutLeg2(knockoutHostOf(phase), roundIdx, matchIdx, teams)
    })
  }

  function simPhaseBracketLeg1(
    tournamentId: string,
    phaseId: string,
    roundIdx: number,
    matchIdx: number
  ) {
    withPhase(tournamentId, phaseId, (phase, t, teams) => {
      if (!phase.rounds) return
      simulateKnockoutLeg1(
        knockoutHostOf(phase, t),
        roundIdx,
        matchIdx,
        teams,
        tournamentAdjustments(t)
      )
    })
  }

  function simPhaseBracketLeg2(
    tournamentId: string,
    phaseId: string,
    roundIdx: number,
    matchIdx: number
  ) {
    withPhase(tournamentId, phaseId, (phase, t, teams) => {
      if (!phase.rounds) return
      simulateKnockoutLeg2(
        knockoutHostOf(phase, t),
        roundIdx,
        matchIdx,
        teams,
        tournamentAdjustments(t)
      )
    })
  }

  function simPhaseBracketMatch(
    tournamentId: string,
    phaseId: string,
    roundIdx: number,
    matchIdx: number
  ) {
    withPhase(tournamentId, phaseId, (phase, t, teams) => {
      if (!phase.rounds) return
      simulateKnockoutTie(
        knockoutHostOf(phase, t),
        roundIdx,
        matchIdx,
        teams,
        tournamentAdjustments(t)
      )
    })
  }

  function simPhaseBracketRound(tournamentId: string, phaseId: string, roundIdx: number) {
    withPhase(tournamentId, phaseId, (phase, t, teams) => {
      if (!phase.rounds) return
      simulateKnockoutRound(knockoutHostOf(phase, t), roundIdx, teams, tournamentAdjustments(t))
    })
  }

  /**
   * A knockout round minus the managed team's own tie — used right after the
   * user plays one leg of it, so the other leg stays theirs to play rather than
   * being swept up with the rest of the round.
   */
  function simPhaseRoundExceptManager(tournamentId: string, phaseId: string, roundIdx: number) {
    withPhase(tournamentId, phaseId, (phase, t, teams) => {
      if (!phase.rounds) return
      const teamId = t.manager?.teamId
      const host = knockoutHostOf(phase, t)
      phase.rounds[roundIdx]?.matches.forEach((match, mi) => {
        if (teamId && (match.homeId === teamId || match.awayId === teamId)) return
        simulateKnockoutTie(host, roundIdx, mi, teams, tournamentAdjustments(t))
      })
    })
  }

  function simAllPhaseBracket(tournamentId: string, phaseId: string) {
    withPhase(tournamentId, phaseId, (phase, t, teams) => {
      if (!phase.rounds) return
      const host = knockoutHostOf(phase, t)
      simulateKnockoutAll(host, teams, {
        adjustments: () => tournamentAdjustments(t),
        stopAfterRound: (next) => hasTieFrom(host, next, t.manager?.teamId),
        onFinished: () => simulateThirdPlaceTie(host, teams, tournamentAdjustments(t)),
      })
    })
  }

  function setPhaseThirdPlaceResult(
    tournamentId: string,
    phaseId: string,
    home: number,
    away: number,
    penHome?: number,
    penAway?: number
  ) {
    withPhase(tournamentId, phaseId, (phase) => {
      const m = phase.thirdPlaceMatch
      if (!m) return
      m.result = result(home, away, penHome, penAway)
      // Leg 1 owns the tie, exactly as in the bracket itself.
      if (m.leg2Result !== undefined) m.leg2Result = null
    })
  }

  function setPhaseThirdPlaceLeg2Result(
    tournamentId: string,
    phaseId: string,
    home: number,
    away: number,
    penHome?: number,
    penAway?: number
  ) {
    withPhase(tournamentId, phaseId, (phase) => {
      const m = phase.thirdPlaceMatch
      if (!m || m.leg2Result === undefined) return
      m.leg2Result = result(home, away, penHome, penAway)
    })
  }

  function clearPhaseThirdPlaceResult(tournamentId: string, phaseId: string) {
    withPhase(tournamentId, phaseId, (phase) => {
      const m = phase.thirdPlaceMatch
      if (!m) return
      m.result = null
      if (m.leg2Result !== undefined) m.leg2Result = null
    })
  }

  function clearPhaseThirdPlaceLeg2Result(tournamentId: string, phaseId: string) {
    withPhase(tournamentId, phaseId, (phase) => {
      const m = phase.thirdPlaceMatch
      if (!m || m.leg2Result === undefined) return
      m.leg2Result = null
    })
  }

  /** Leg 1 only, so a double-legged third-place tie can be played one leg at a time. */
  function simPhaseThirdPlaceLeg1(tournamentId: string, phaseId: string) {
    withPhase(tournamentId, phaseId, (phase, t, teams) => {
      const m = phase.thirdPlaceMatch
      if (!m || !m.homeId || !m.awayId || m.leg2Result === undefined) return
      m.result = simulateMatch(m, teams, tournamentAdjustments(t), t.homeAdvantage)
      m.leg2Result = null
    })
  }

  function simPhaseThirdPlaceLeg2(tournamentId: string, phaseId: string) {
    withPhase(tournamentId, phaseId, (phase, t, teams) => {
      const m = phase.thirdPlaceMatch
      if (!m || !m.homeId || !m.awayId || !m.result || m.leg2Result === undefined) return
      m.leg2Result = decideLeg2Result(m, teams, tournamentAdjustments(t), t.homeAdvantage)
    })
  }

  function simPhaseThirdPlace(tournamentId: string, phaseId: string) {
    withPhase(tournamentId, phaseId, (phase, t, teams) => {
      if (!phase.thirdPlaceMatch) return
      simulateThirdPlaceTie(knockoutHostOf(phase, t), teams, tournamentAdjustments(t))
    })
  }

  return {
    setPhaseBracketResult,
    setPhaseBracketLeg2Result,
    clearPhaseBracketResult,
    clearPhaseBracketLeg2Result,
    simPhaseBracketLeg1,
    simPhaseBracketLeg2,
    simPhaseBracketMatch,
    simPhaseBracketRound,
    simPhaseRoundExceptManager,
    simAllPhaseBracket,
    setPhaseThirdPlaceResult,
    setPhaseThirdPlaceLeg2Result,
    clearPhaseThirdPlaceResult,
    clearPhaseThirdPlaceLeg2Result,
    simPhaseThirdPlaceLeg1,
    simPhaseThirdPlaceLeg2,
    simPhaseThirdPlace,
  }
}
