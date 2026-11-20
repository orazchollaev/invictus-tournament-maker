import { computed } from "vue"
import { useSettingsStore } from "@/modules/settings/store"

/**
 * The winter season: every year from 20 November up to (not including)
 * 10 January. Outside it the winter effects and their setting do not exist.
 */
export function isWinterSeason(date: Date): boolean {
  const month = date.getMonth()
  const day = date.getDate()
  if (month === 10) return day >= 20
  if (month === 11) return true
  if (month === 0) return day < 10
  return false
}

// Read once per launch: a session that crosses midnight on 10 January keeps its snow.
const inSeason = isWinterSeason(new Date())

/** Whether it is the season (the setting shows) and whether the effects are on. */
export function useWinter() {
  const settings = useSettingsStore()
  return {
    inSeason,
    active: computed(() => inSeason && settings.winterEffects),
  }
}
