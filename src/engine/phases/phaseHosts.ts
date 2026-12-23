// engine/phases/phaseHosts.ts
//
// A phase seen as the plain group stage, league or bracket it contains, so the engine's own
// scoring and knockout rules run on it unchanged.
import type { TournamentPhase } from "@/modules/tournament/types"
import type {
  ScoringHost,
  VenueHost,
  GroupHost,
  LeagueHost,
  KnockoutHost,
} from "@/engine/core/hosts"
import { phaseVenue } from "@/engine/core/venue"
import { recalcStandings } from "@/engine/formats/groups"
import { recalcLeagueStandings } from "@/engine/formats/league"

// ─── Container hosts ─────────────────────────────────────────────
//
// The adapters that let the ordinary group/league/knockout helpers act on a
// phase. Each one hands back the phase's *own* arrays, never copies, so a
// simulated result lands on the phase and stays reactive.

export function phaseScoring(phase: TournamentPhase): ScoringHost {
  const cfg = phase.config
  const scoring =
    cfg.kind === "group"
      ? cfg.group
      : cfg.kind === "league"
        ? cfg.league
        : cfg.kind === "swiss"
          ? cfg.swiss
          : undefined
  if (!scoring) return {}
  return {
    tiebreaker: scoring.tiebreaker,
    winPoints: scoring.winPoints,
    drawPoints: scoring.drawPoints,
    lossPoints: scoring.lossPoints,
  }
}

/*
 * `venue` is the tournament the phase belongs to, read for its home edge.
 * Only the simulating call sites pass it; a host built to record a result or
 * check completion has no use for where the match is played.
 */

export function groupHostOf(phase: TournamentPhase, venue?: VenueHost): GroupHost {
  return { ...phaseScoring(phase), ...phaseVenue(phase, venue), groups: phase.groups }
}

export function leagueHostOf(phase: TournamentPhase, venue?: VenueHost): LeagueHost {
  return {
    ...phaseScoring(phase),
    ...phaseVenue(phase, venue),
    teamIds: phase.teamIds,
    league: phase.league,
  }
}

export function knockoutHostOf(phase: TournamentPhase, venue?: VenueHost): KnockoutHost {
  return {
    ...phaseVenue(phase, venue),
    // An unbuilt phase has no rounds yet; the empty array keeps every read
    // safe without quietly giving the phase a container it has not earned.
    rounds: phase.rounds ?? [],
    doubleElim: phase.config.kind === "knockout" ? !!phase.config.knockout.doubleElim : false,
    redrawRounds: phase.config.kind === "knockout" ? !!phase.config.knockout.redrawRounds : false,
    hasThirdPlace: phase.config.kind === "knockout" ? phase.config.knockout.hasThirdPlace : false,
    thirdPlaceMatch: phase.thirdPlaceMatch,
  }
}

// ─── Standings and completion ────────────────────────────────────

/** Brings a phase's table(s) up to date with its results. */
export function recalcPhase(phase: TournamentPhase) {
  const scoring = phaseScoring(phase)
  const args = [
    scoring.tiebreaker,
    scoring.winPoints ?? 3,
    scoring.drawPoints ?? 1,
    scoring.lossPoints ?? 0,
  ] as const
  if (phase.groups) for (const group of phase.groups) recalcStandings(group, ...args)
  if (phase.league) recalcLeagueStandings(phase.league, ...args)
}
