import { computed } from "vue"
import { useI18n } from "vue-i18n"
import type {
  GroupConfigPayload,
  KnockoutConfigPayload,
  LeagueConfigPayload,
  SwissConfigPayload,
  VenueConfigPayload,
} from "@/features/format/utils/types"
import { assignRefs } from "@/shared/composables/refsOf"
import type { SettingsValues } from "../utils/settingsValues"
import type { TournamentSettingsDraft } from "./useTournamentSettingsDraft"
import { useVenueSummary } from "@/features/format/composables/useVenueSummary"
import type { DrawRules } from "@/domain"

/**
 * The format card's one-line summaries (what each config button shows without
 * opening its modal) and the handlers that write a modal's payload back into
 * the settings draft. Nothing is saved here — the page's Save does that.
 */
export function useSettingsFormatConfig(draft: TournamentSettingsDraft) {
  const { t } = useI18n()

  const group = computed(() => {
    const base = t("tournament.create.config.groupsAndAdvance", {
      groups: draft.groupCount.value,
      advance: draft.qualifiersPerGroup.value * draft.groupCount.value,
    })
    if (draft.wildcardCount.value <= 0) return base
    return `${base} · ${t("tournament.create.config.wildcardsShort", { n: draft.wildcardCount.value })}`
  })

  const knockout = computed(() => {
    if (draft.isLeagueFormat.value) {
      return t("tournament.create.config.playoffShort", { n: draft.playoffQualifierCount.value })
    }
    const thirdPlace = draft.hasThirdPlace.value
      ? t("tournament.create.config.thirdPlaceOn")
      : t("tournament.create.config.noThirdPlace")
    return `${t(`common.${draft.drawType.value}`)} · ${thirdPlace}`
  })

  const swiss = computed(() => {
    const opponents = t("tournament.create.config.swissOpponentsShort", {
      n: draft.swissOpponentCount.value,
    })
    const draw =
      draft.drawType.value === "seeded" && draft.swissPotCount.value > 1
        ? t("tournament.create.config.swissPotsShort", { n: draft.swissPotCount.value })
        : t("common.random")
    return `${opponents} · ${draw}`
  })

  const league = computed(() =>
    draft.tierCount.value > 1
      ? t("tournament.create.config.divisionsShort", { n: draft.tierCount.value })
      : t("tournament.create.config.singleDivisionShort")
  )

  const venue = useVenueSummary(draft.homeAdvantage, draft.neutralFinal, draft.hasFinal)

  const write = (values: Partial<SettingsValues>) => assignRefs<SettingsValues>(draft, values)

  function applyKnockout(payload: KnockoutConfigPayload) {
    // A group stage has its own draw type, and an existing bracket keeps its kind.
    const { drawType, doubleElim: _, groupPlayoffSeedMode, ...rest } = payload
    if (!draft.isGroupFormat.value) write({ drawType })
    write({ ...rest, playoffSeedMode: groupPlayoffSeedMode })
  }

  function applySwiss(payload: SwissConfigPayload) {
    const { opponentCount, potCount, balanceHomeAway, legMode, ...rest } = payload
    write({
      ...rest,
      swissOpponentCount: opponentCount,
      swissPotCount: potCount,
      swissBalanceHomeAway: balanceHomeAway,
      leagueLegMode: legMode,
    })
  }

  function applyLeague(payload: LeagueConfigPayload) {
    // Teams are only put in divisions by hand while the tournament is being made.
    const { tierAssignments: _, ...rest } = payload
    write(rest)
  }

  const applyGroup = (payload: GroupConfigPayload) => write(payload)
  const applyVenue = (payload: VenueConfigPayload) => write(payload)
  const applyDrawRules = (drawRules: DrawRules | null) => write({ drawRules })

  return {
    summaries: { group, knockout, swiss, league, venue },
    applyDrawRules,
    applyGroup,
    applyKnockout,
    applySwiss,
    applyLeague,
    applyVenue,
  }
}
