// The draw ceremony's input for one phase of a custom tournament. Three places
// open a ceremony on a phase (creating a tournament, starting its next season,
// advancing into a later phase), and all three have to describe it alike.
import {
  buildPlayoffPots,
  buildPots,
  phaseEntrantCount,
  phaseSeedMode,
  playoffPhaseDraw,
  roundPairs,
  type CeremonyContext,
  type DrawMode,
  type DrawPlan,
  type DrawRules,
  type Pot,
} from "@/engine"
import type { Team } from "@/modules/teams/types"
import type { Round, Tournament, TournamentPhase } from "@/modules/tournament/types"

/** What a ceremony shows, and the pots and pairing it is held to when those are already decided. */
export interface CeremonySetup {
  context: CeremonyContext
  pots?: Pot[]
  plan?: DrawPlan
}

export function phaseCeremonyContext(
  phase: TournamentPhase,
  teams: Team[],
  drawRules: DrawRules | undefined,
  fallbackMode: DrawMode = "seeded"
): CeremonyContext {
  const cfg = phase.config
  return {
    kind: phase.kind === "group" ? "group" : phase.kind === "swiss" ? "swiss" : "bracket",
    teams,
    drawMode: phaseSeedMode(phase) ?? fallbackMode,
    groupCount: cfg.kind === "group" ? cfg.group.groupCount : undefined,
    drawRules,
    swiss:
      cfg.kind === "swiss"
        ? {
            opponentCount: cfg.swiss.opponentCount,
            potCount: cfg.swiss.potCount,
            balanceHomeAway: cfg.swiss.balanceHomeAway,
            seed: cfg.swiss.seed,
          }
        : undefined,
  }
}

/**
 * The group phase feeding a knockout, when a single played group phase is all
 * that feeds it. Anything more mixed has no one finishing table to seed from.
 */
function knockoutGroupSource(t: Tournament, phaseId: string) {
  const incoming = (t.phaseEdges ?? []).filter((e) => e.toPhaseId === phaseId)
  if (incoming.length !== 1) return undefined
  const source = t.phases?.find((p) => p.id === incoming[0].fromPhaseId)
  if (source?.kind !== "group" || !source.groups?.length) return undefined
  return source
}

/** The ceremony that starts a later phase, drawn from the field that reached it. */
export function phaseStartCeremony(
  t: Tournament,
  phase: TournamentPhase,
  fieldIds: string[],
  allTeams: Team[]
): CeremonySetup {
  const ids = new Set(fieldIds)
  const teams = allTeams.filter((tm) => ids.has(tm.id))
  const context = phaseCeremonyContext(phase, teams, t.drawRules)

  // A play-off pairs without byes, which the ceremony's own bracket draw
  // cannot do, so the phase works out its pairing and the ceremony reveals it.
  if (phase.kind === "playoff") {
    const draw = playoffPhaseDraw(phase, fieldIds, allTeams)
    return { context, pots: draw?.pots ?? buildPots(context), plan: draw?.plan }
  }

  // A knockout drawn out of a group stage seeds by where each side finished,
  // not by power — "Group Winners" and "Runners-up" are the pots the user
  // expects to see, and buildPlayoffPots already builds exactly those from a
  // set of groups. Handing it a view of the source phase is all that takes.
  //
  // Direct entrants are in no group, so with any of them the pots fall back
  // to the ordinary power split.
  const source =
    phase.kind === "knockout" && context.drawMode === "seeded" && !phaseEntrantCount(phase)
      ? knockoutGroupSource(t, phase.id)
      : undefined
  if (!source) return { context, pots: buildPots(context) }
  const groupCfg = source.config.kind === "group" ? source.config.group : undefined
  return {
    context,
    pots: buildPlayoffPots(
      {
        ...t,
        groups: source.groups,
        qualifiersPerGroup: groupCfg?.qualifiersPerGroup,
        wildcardCount: groupCfg?.wildcardCount ?? 0,
      },
      allTeams
    ),
  }
}

/** Replays a round the engine has already drawn: one pot, revealed pair by pair. */
export function redrawCeremony(round: Round, label: string, allTeams: Team[]): CeremonySetup {
  const pairs = roundPairs(round)
  const ids = pairs.flat()
  return {
    context: {
      kind: "playoff",
      teams: allTeams.filter((tm) => ids.includes(tm.id)),
      drawMode: "random",
    },
    pots: [{ label, teamIds: ids }],
    plan: {
      orderedIds: ids,
      sequence: pairs.flatMap(([home, away], i) => [
        { teamId: home, potIdx: 0, targetLabel: `Match ${i + 1}` },
        { teamId: away, potIdx: 0, targetLabel: `Match ${i + 1}` },
      ]),
    },
  }
}
