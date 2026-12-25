import { computed, type ComputedRef } from "vue"
import { getLeaguePlayoffData, isLeagueLike, isSwiss } from "@/domain"
import { refsOf } from "@/shared/composables/refsOf"
import type { Tournament } from "@/domain/types/tournament"
import {
  readSettings,
  sameSetting,
  type SettingsKey,
  type SettingsValues,
} from "../utils/settingsValues"
import { useSettingsSave } from "./useSettingsSave"

/** Fields that only mean something in some formats. Elsewhere they never count as changed. */
const LEAGUE_FIELDS: SettingsKey[] = [
  "leagueLegMode",
  "playoffEnabled",
  "playoffQualifierCount",
  "leaguePlayoffSeedMode",
]
const DIVISION_FIELDS: SettingsKey[] = ["tierCount", "promotionCount", "promotionPlayoffSize"]
const SWISS_FIELDS: SettingsKey[] = ["swissOpponentCount", "swissPotCount", "swissBalanceHomeAway"]
const STANDINGS_FIELDS: SettingsKey[] = [
  "winPoints",
  "drawPoints",
  "lossPoints",
  "teamPointAdjustments",
]

/**
 * Editable copy of a tournament's configuration.
 *
 * The page binds the refs, `hasChanges` says whether the Save button is live,
 * and `save()` dispatches only the store actions whose field actually moved —
 * several of them rebuild fixtures, so writing them unconditionally would
 * regenerate the draw on every save. The fields are in ../utils/settingsValues.ts.
 */
export function useTournamentSettingsDraft(
  tournamentId: ComputedRef<string>,
  tournament: ComputedRef<Tournament | undefined>
) {
  const original = tournament
  const originalPlayoff = computed(() =>
    original.value ? getLeaguePlayoffData(original.value) : undefined
  )
  const fields = refsOf<SettingsValues>(readSettings(original.value))

  // Swiss shares the league's table, playoff and scoring settings, so it takes
  // the same branches everywhere below; only the fixture shape is its own.
  const isLeagueFormat = computed(() => !!original.value && isLeagueLike(original.value))
  const isSwissFormat = computed(() => !!original.value && isSwiss(original.value))
  const isGroupFormat = computed(() => original.value?.format === "group+bracket")
  /**
   * The phase graph is fixed at creation, so this page only ever shows it.
   * Every other format flag above is false for a custom tournament, which is
   * what keeps the fixed-format config cards off the page on its own.
   */
  const isCustomFormat = computed(() => original.value?.format === "custom")
  const isMultiTier = computed(() => (original.value?.tiers?.length ?? 0) > 1)
  const usesStandings = computed(() => isLeagueFormat.value || isGroupFormat.value)
  /** A final to move to neutral ground. A custom graph sets that per knockout phase. */
  const hasFinal = computed(
    () => !isCustomFormat.value && (!isLeagueFormat.value || fields.playoffEnabled.value)
  )

  // ── What moved ─────────────────────────────────────────────────────────

  /** The tournament as it is now: while a save runs, it follows each step. */
  const saved = computed(() => readSettings(original.value))

  /** The value a save would write, where that is not simply what the field holds. */
  function valueOf<K extends SettingsKey>(key: K): SettingsValues[K]
  function valueOf(key: SettingsKey) {
    if (key === "name") return fields.name.value.trim() || saved.value.name
    if (key === "neutralFinal") return hasFinal.value && fields.neutralFinal.value
    return fields[key].value
  }

  function applies(key: SettingsKey): boolean {
    if (LEAGUE_FIELDS.includes(key)) return isLeagueFormat.value
    if (DIVISION_FIELDS.includes(key)) return isMultiTier.value
    if (SWISS_FIELDS.includes(key)) return isSwissFormat.value
    if (STANDINGS_FIELDS.includes(key)) return usesStandings.value
    return true
  }

  /** Whether any of these fields differs from the tournament. */
  function changed(...keys: SettingsKey[]): boolean {
    return keys.some((key) => applies(key) && !sameSetting(key, valueOf(key), saved.value[key]))
  }

  const hasChanges = computed(
    () => !!original.value && changed(...(Object.keys(fields) as SettingsKey[]))
  )

  const save = useSettingsSave({
    tournamentId,
    original,
    fields,
    saved,
    valueOf,
    changed,
    isLeagueFormat,
    isSwissFormat,
    usesStandings,
  })

  return {
    ...fields,
    // derived
    originalPlayoff,
    isCustomFormat,
    isLeagueFormat,
    isSwissFormat,
    isGroupFormat,
    isMultiTier,
    hasFinal,
    hasChanges,
    save,
  }
}

/** Everything the settings page and its cards bind to. */
export type TournamentSettingsDraft = ReturnType<typeof useTournamentSettingsDraft>
