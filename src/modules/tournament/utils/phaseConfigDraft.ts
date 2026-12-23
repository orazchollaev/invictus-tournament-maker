// The settings of one custom phase while they are being edited: every optional
// field filled in going in, and everything held to the phase's size coming out.
import { clampSwissOpponentCount, normalizeTiebreaker } from "@/engine"
import type {
  KnockoutStage,
  LegMode,
  PhaseConfig,
  PhaseGroupConfig,
  PhaseKnockoutConfig,
  PhaseLeagueConfig,
  PhasePlayoffConfig,
  PhaseSwissConfig,
} from "@/modules/tournament/types"

export type KnockoutDraft = Required<Omit<PhaseKnockoutConfig, "roundLegModes">> & {
  roundLegModes: Record<KnockoutStage, LegMode>
}

export type PhaseConfigDraft =
  | { kind: "group"; group: PhaseGroupConfig }
  | { kind: "league"; league: Required<PhaseLeagueConfig> }
  | { kind: "swiss"; swiss: PhaseSwissConfig }
  | { kind: "knockout"; knockout: KnockoutDraft }
  | { kind: "playoff"; playoff: PhasePlayoffConfig }

const KNOCKOUT_STAGES: KnockoutStage[] = ["r64", "r32", "r16", "quarterfinal", "semifinal"]

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

/** What a phase of this many teams has room for. Every stepper and the save are held to these. */
export const phaseLimits = {
  groups: (teams: number) => Math.max(2, Math.floor(teams / 2)),
  qualifiersPerGroup: (teams: number, groups: number) =>
    groups > 0 ? Math.max(1, Math.floor(teams / groups)) : 1,
  opponents: (teams: number) => Math.max(1, teams - 1),
  pots: (teams: number) => clamp(Math.floor(teams / 2), 1, 8),
  /** Each round halves the field, so the rounds it can hold are its whole halvings. */
  playoffRounds: (teams: number) => Math.max(1, Math.floor(Math.log2(teams))),
  /** At least two teams always stay, so the table is still a table. */
  relegation: (teams: number) => Math.max(0, teams - 2),
}

/** A copy of the phase's settings the sheet can edit freely. */
export function phaseConfigDraft(config: PhaseConfig): PhaseConfigDraft {
  switch (config.kind) {
    case "group":
      return {
        kind: "group",
        group: { ...config.group, tiebreaker: normalizeTiebreaker(config.group.tiebreaker) },
      }
    case "league":
      return {
        kind: "league",
        league: {
          ...config.league,
          relegationCount: config.league.relegationCount ?? 0,
          tiebreaker: normalizeTiebreaker(config.league.tiebreaker),
        },
      }
    case "swiss":
      return {
        kind: "swiss",
        swiss: { ...config.swiss, tiebreaker: normalizeTiebreaker(config.swiss.tiebreaker) },
      }
    case "playoff":
      return { kind: "playoff", playoff: { ...config.playoff } }
    case "knockout": {
      const { knockout } = config
      return {
        kind: "knockout",
        knockout: {
          ...knockout,
          doubleElim: !!knockout.doubleElim,
          neutralFinal: !!knockout.neutralFinal,
          redrawRounds: !!knockout.redrawRounds,
          roundLegModes: Object.fromEntries(
            KNOCKOUT_STAGES.map((s) => [s, knockout.roundLegModes[s] ?? knockout.knockoutLegMode])
          ) as Record<KnockoutStage, LegMode>,
        },
      }
    }
  }
}

/** Pulls a group draft back inside its limits; a wildcard needs a place that misses out. */
export function fitGroupConfig(group: PhaseGroupConfig, teams: number): PhaseGroupConfig {
  const groupCount = clamp(group.groupCount, 2, phaseLimits.groups(teams))
  const maxQualifiers = phaseLimits.qualifiersPerGroup(teams, groupCount)
  const qualifiersPerGroup = clamp(group.qualifiersPerGroup, 1, maxQualifiers)
  return {
    ...group,
    groupCount,
    qualifiersPerGroup,
    wildcardCount:
      qualifiersPerGroup < maxQualifiers ? Math.min(group.wildcardCount, groupCount) : 0,
  }
}

/** The settings to store: held to the phase's size, with the switched-off options left out. */
export function savedPhaseConfig(draft: PhaseConfigDraft, teams: number): PhaseConfig {
  switch (draft.kind) {
    case "group":
      return { kind: "group", group: fitGroupConfig(draft.group, teams) }
    case "league": {
      const { relegationCount, ...league } = draft.league
      const relegated = Math.min(relegationCount, phaseLimits.relegation(teams))
      return {
        kind: "league",
        league: { ...league, ...(relegated > 0 ? { relegationCount: relegated } : {}) },
      }
    }
    case "swiss":
      return {
        kind: "swiss",
        swiss: {
          ...draft.swiss,
          // Clamped through the engine's own rule: an odd number of total match
          // slots has no valid draw, and a silently empty fixture is worse than
          // one that shrinks by a team.
          opponentCount: clampSwissOpponentCount(teams, draft.swiss.opponentCount),
          potCount: clamp(draft.swiss.potCount, 1, phaseLimits.pots(teams)),
        },
      }
    case "playoff":
      return {
        kind: "playoff",
        playoff: {
          ...draft.playoff,
          roundCount: clamp(draft.playoff.roundCount, 1, phaseLimits.playoffRounds(teams)),
        },
      }
    case "knockout": {
      const { doubleElim, neutralFinal, redrawRounds, ...knockout } = draft.knockout
      return {
        kind: "knockout",
        knockout: {
          ...knockout,
          roundLegModes: { ...knockout.roundLegModes },
          hasThirdPlace: knockout.hasThirdPlace && !doubleElim,
          ...(doubleElim ? { doubleElim: true } : {}),
          ...(neutralFinal ? { neutralFinal: true } : {}),
          ...(redrawRounds && !doubleElim ? { redrawRounds: true } : {}),
        },
      }
    }
  }
}
