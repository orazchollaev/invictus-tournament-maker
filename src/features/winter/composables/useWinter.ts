import { computed } from "vue"
import { useSettingsStore } from "@/data/settings/store"
import { dialogState, showConfirm } from "@/shared/composables/useDialog"
import { hasOpenOverlay } from "@/shared/composables/useBackStack"
import { supportOpen } from "@/features/support/composables/useSupport"
import { i18n } from "@/shared/i18n"
import { currentAnnouncement } from "@/features/announcements/composables/useAnnouncements"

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

/** The year a season started in: January belongs to the season of the November before. */
export function winterSeasonYear(date: Date): number {
  return date.getMonth() === 0 ? date.getFullYear() - 1 : date.getFullYear()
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

const ASKED_KEY = "invictus_winter_asked"
const PROMPT_DELAY_MS = 4_000

/** Unreadable storage counts as asked: an answer could not be kept anyway. */
function askedThisSeason(): boolean {
  try {
    return (Number(localStorage.getItem(ASKED_KEY)) || 0) >= winterSeasonYear(new Date())
  } catch {
    return true
  }
}

/**
 * The user set the switch themselves: that is this season's answer, so the
 * launch prompt neither asks again nor turns the effects back on.
 */
export function markWinterAnswered() {
  try {
    localStorage.setItem(ASKED_KEY, String(winterSeasonYear(new Date())))
  } catch {}
}

/**
 * Once a season, on the first launch from 20 November, turns the effects back on
 * (a switch turned off last winter would otherwise hide them for good) and asks
 * whether to keep them. Waits for anything else already on screen; a launch that
 * could not ask tries again next time.
 */
export function scheduleWinterPrompt() {
  if (!inSeason) return
  const year = winterSeasonYear(new Date())
  if (askedThisSeason()) return
  const settings = useSettingsStore()
  settings.winterEffects = true

  setTimeout(async () => {
    if (
      askedThisSeason() ||
      dialogState.visible ||
      hasOpenOverlay() ||
      supportOpen.value ||
      currentAnnouncement.value !== null ||
      !settings.onboardingSeen
    )
      return
    try {
      localStorage.setItem(ASKED_KEY, String(year))
    } catch {
      return
    }
    const t = i18n.global.t
    const keep = await showConfirm(t("settings.winter.prompt"), {
      confirmLabel: t("settings.winter.keep"),
      cancelLabel: t("settings.winter.turnOff"),
      note: t("settings.winter.promptNote"),
      // Tapping past it keeps the snow: only the button turns it off.
      dismissValue: true,
    })
    settings.winterEffects = keep
  }, PROMPT_DELAY_MS)
}
