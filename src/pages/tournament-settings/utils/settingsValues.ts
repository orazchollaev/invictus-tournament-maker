// The settings page's fields: what each one is on a tournament, and when two
// values of it are the same. The draft, the "unsaved changes" check and the save
// all read them from here.
import {
  DEFAULT_TIEBREAKER,
  getLeaguePlayoffData,
  KNOCKOUT_STAGES,
  sameTiebreaker,
  type DrawRules,
} from "@/domain"
import type {
  DrawType,
  KnockoutStage,
  LeaguePlayoffSeedMode,
  LegMode,
  PlayoffSeedMode,
  Tiebreaker,
  Tournament,
} from "@/domain/types/tournament"
import { storedColor, tournamentColor } from "@/shared/constants/tournamentColors"

export interface SettingsValues {
  name: string
  color: string
  teamIds: string[]
  drawType: DrawType
  playoffSeedMode: PlayoffSeedMode
  groupCount: number
  qualifiersPerGroup: number
  wildcardCount: number
  hasThirdPlace: boolean
  groupLegMode: LegMode
  roundLegModes: Record<KnockoutStage, LegMode>
  thirdPlaceLegMode: LegMode
  finalLegMode: LegMode
  leagueLegMode: LegMode
  awayGoals: boolean
  redrawRounds: boolean
  drawRules: DrawRules | null
  tiebreaker: Tiebreaker
  tierCount: number
  promotionCount: number
  promotionPlayoffSize: number
  playoffEnabled: boolean
  playoffQualifierCount: number
  leaguePlayoffSeedMode: LeaguePlayoffSeedMode
  winPoints: number
  drawPoints: number
  lossPoints: number
  /** Null follows the app-wide setting. */
  homeAdvantage: number | null
  neutralFinal: boolean
  teamPointAdjustments: Record<string, number>
  teamPowerAdjustments: Record<string, number>
  swissOpponentCount: number
  swissPotCount: number
  swissBalanceHomeAway: boolean
}

export type SettingsKey = keyof SettingsValues

/** What the tournament has now, with the app's default for anything it never set. */
export function readSettings(t: Tournament | undefined): SettingsValues {
  const playoff = t && getLeaguePlayoffData(t)
  const knockoutLegMode = t?.knockoutLegMode ?? "single"
  return {
    name: t?.name ?? "",
    color: t ? storedColor(tournamentColor(t)) : "",
    teamIds: [...(t?.teamIds ?? [])],
    drawType: t?.drawType ?? "random",
    playoffSeedMode: t?.playoffSeedMode ?? "cross",
    groupCount: t?.groups?.length ?? 2,
    qualifiersPerGroup: t?.qualifiersPerGroup ?? 2,
    wildcardCount: t?.wildcardCount ?? 0,
    hasThirdPlace: !!t?.hasThirdPlace,
    groupLegMode: t?.groupLegMode ?? "single",
    roundLegModes: Object.fromEntries(
      KNOCKOUT_STAGES.map((stage) => [stage, t?.roundLegModes?.[stage] ?? knockoutLegMode])
    ) as Record<KnockoutStage, LegMode>,
    thirdPlaceLegMode: t?.thirdPlaceLegMode ?? "single",
    finalLegMode: t?.finalLegMode ?? "single",
    leagueLegMode: t?.league?.legMode ?? t?.tiers?.[0]?.league.legMode ?? "single",
    awayGoals: !!t?.awayGoals,
    redrawRounds: !!t?.redrawRounds,
    drawRules: t?.drawRules ? { ...t.drawRules } : null,
    tiebreaker: t?.tiebreaker ?? DEFAULT_TIEBREAKER,
    tierCount: t?.tiers?.length ?? 1,
    promotionCount: t?.promotionCount ?? 1,
    promotionPlayoffSize: t?.promotionPlayoffSize ?? 0,
    playoffEnabled: playoff?.enabled ?? false,
    playoffQualifierCount: playoff?.qualifierCount ?? 4,
    leaguePlayoffSeedMode: playoff?.seedMode ?? "seeded",
    winPoints: t?.winPoints ?? 3,
    drawPoints: t?.drawPoints ?? 1,
    lossPoints: t?.lossPoints ?? 0,
    homeAdvantage: t?.homeAdvantage ?? null,
    neutralFinal: !!t?.neutralFinal,
    teamPointAdjustments: { ...t?.teamPointAdjustments },
    teamPowerAdjustments: { ...t?.teamPowerAdjustments },
    swissOpponentCount: t?.swiss?.opponentCount ?? 8,
    swissPotCount: t?.swiss?.potCount ?? 4,
    swissBalanceHomeAway: t?.swiss?.balanceHomeAway ?? true,
  }
}

type Same<T> = (a: T, b: T) => boolean

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Fields a plain `===` cannot compare. */
const SAME: { [K in SettingsKey]?: Same<SettingsValues[K]> } = {
  // The order teams were picked in means nothing.
  teamIds: (a, b) => a.length === b.length && b.every((id) => a.includes(id)),
  roundLegModes: (a, b) => KNOCKOUT_STAGES.every((stage) => a[stage] === b[stage]),
  tiebreaker: sameTiebreaker,
  drawRules: sameJson,
  teamPointAdjustments: sameJson,
  teamPowerAdjustments: sameJson,
}

export function sameSetting<K extends SettingsKey>(
  key: K,
  a: SettingsValues[K],
  b: SettingsValues[K]
): boolean {
  const same: Same<SettingsValues[K]> | undefined = SAME[key]
  return same ? same(a, b) : a === b
}
