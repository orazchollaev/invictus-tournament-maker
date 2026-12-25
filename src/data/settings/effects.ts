// data/settings/effects.ts
//
// What a setting changes outside the store: the page, the language and the
// match engine. Each runs once at start and again whenever its setting moves.
import { watch } from "vue"
import {
  dynamicPower as withRating,
  normalizeTiebreaker,
  setPowerResolver,
  setSimConfig,
  setTableConfig,
} from "@/domain"
import { i18n, isRtl, loadLocale } from "@/shared/i18n"
import type { RefsOf } from "@/shared/composables/refsOf"
import { usePlayersStore } from "@/data/players/store"
import { useRankingStore } from "@/data/ranking/store"
import { applyAccent } from "./accent"
import type { Settings } from "./types"

export function useSettingsEffects(settings: RefsOf<Settings>) {
  const {
    theme,
    locale,
    primaryColor,
    surpriseFactor,
    tiebreaker,
    formFactorEnabled,
    homeAdvantage,
    redCardImpact,
    injuriesEnabled,
    fatigueFactorEnabled,
    moraleFactorEnabled,
    injuryFatigueImpact,
    usePlayerPower,
    dynamicPower,
  } = settings

  watch(
    theme,
    (val) => {
      document.documentElement.setAttribute("data-theme", val)
    },
    { immediate: true }
  )

  watch(
    locale,
    async (val) => {
      await loadLocale(val)
      i18n.global.locale.value = val
      document.documentElement.setAttribute("lang", val)
      document.documentElement.setAttribute("dir", isRtl(val) ? "rtl" : "ltr")
    },
    { immediate: true }
  )

  watch(primaryColor, applyAccent, { immediate: true })

  watch(surpriseFactor, (val) => setSimConfig({ surpriseFactor: val }), { immediate: true })
  watch(
    tiebreaker,
    (val) => {
      // Builds before the ordered list saved one of two presets; hydrating one
      // rewrites it as the list it always meant.
      if (!Array.isArray(val)) {
        tiebreaker.value = normalizeTiebreaker(val)
        return
      }
      setTableConfig({ tiebreaker: val })
    },
    { immediate: true }
  )
  watch(formFactorEnabled, (val) => setSimConfig({ formFactor: val }), { immediate: true })
  watch(homeAdvantage, (val) => setSimConfig({ homeAdvantage: val }), { immediate: true })
  watch(redCardImpact, (val) => setSimConfig({ redCardImpact: val }), { immediate: true })
  watch(injuriesEnabled, (val) => setSimConfig({ injuriesEnabled: val }), { immediate: true })
  watch(fatigueFactorEnabled, (val) => setSimConfig({ fatigueFactor: val }), { immediate: true })
  watch(moraleFactorEnabled, (val) => setSimConfig({ moraleFactor: val }), { immediate: true })
  watch(injuryFatigueImpact, (val) => setSimConfig({ injuryFatigueImpact: val }), {
    immediate: true,
  })

  const playersStore = usePlayersStore()
  watch(
    [usePlayerPower, dynamicPower],
    ([players, dynamic]) => {
      if (!players && !dynamic) {
        setPowerResolver(null)
        return
      }
      // The rating moves the power the squad gives, not the bare static number,
      // so the two settings stack rather than one silently replacing the other.
      const ranking = dynamic ? useRankingStore() : null
      setPowerResolver((team) => {
        let power = team.power
        if (players) {
          const squad = playersStore.byTeam(team.id)
          if (squad.length) {
            const avgSquadPower = squad.reduce((sum, p) => sum + p.power, 0) / squad.length
            power = Math.round((team.power + avgSquadPower) / 2)
          }
        }
        return ranking ? withRating(power, ranking.rowOf(team.id)) : power
      })
    },
    { immediate: true }
  )
}
