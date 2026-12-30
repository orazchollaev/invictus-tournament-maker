import { ref } from "vue"
import { useI18n } from "vue-i18n"
import { useRouter } from "vue-router"
import { useMusicStore } from "@/data/music/store"
import { useProStore } from "@/data/pro/store"
import { useSettingsStore } from "@/data/settings/store"
import { openSupport } from "@/features/support/composables/useSupport"
import { useWinter } from "@/features/winter/composables/useWinter"
import { isMarketAvailable } from "@/data/market/authService"
import { APP_VERSION } from "@/shared/constants"
import { showConfirm } from "@/shared/composables/useDialog"
import { LOCALES } from "@/shared/i18n"
import type { ActionId, SettingItem } from "../utils/settingsIndex"
import { useDataManagement } from "./useDataManagement"

/** The sheet a row opened, drawn by SettingsSheets. */
const sheet = ref<"track" | "language" | "pro" | "about" | null>(null)

/** What the rows that are not a control do, and the value they show. */
export function useSettingActions() {
  const { t } = useI18n()
  const router = useRouter()
  const settings = useSettingsStore()
  const music = useMusicStore()
  const pro = useProStore()
  const { clearData } = useDataManagement()

  async function resetSettings() {
    const ok = await showConfirm(t("settings.resetSettings.desc"), {
      confirmLabel: t("settings.resetSettings.btn"),
    })
    if (ok) settings.resetAll()
  }

  function run(id: ActionId) {
    switch (id) {
      case "market":
        return router.push("/market")
      case "guide":
        return router.push("/guide")
      case "tutorials":
        return window.open("https://www.youtube.com/@ShiftFnDev", "_blank", "noopener")
      case "support":
        return openSupport("settings")
      case "reset":
        return resetSettings()
      case "clear":
        return clearData()
      default:
        sheet.value = id
    }
  }

  function valueOf(id: ActionId): string {
    if (id === "track") {
      return music.allTracks().find((track) => track.id === music.currentTrackId)?.name ?? ""
    }
    if (id === "language") return LOCALES.find((l) => l.value === settings.locale)?.label ?? ""
    if (id === "pro") return pro.active ? t("common.on") : ""
    if (id === "about") return `v${APP_VERSION}`
    return ""
  }

  return { sheet, run, valueOf }
}

/** Whether a setting has anything to do here: the market is not everywhere, the snow not all year. */
export function useAvailableSettings() {
  const { inSeason } = useWinter()
  return (item: SettingItem) => {
    if (item.id === "market" || item.id === "account") return isMarketAvailable
    return item.id !== "winterEffects" || inSeason
  }
}
