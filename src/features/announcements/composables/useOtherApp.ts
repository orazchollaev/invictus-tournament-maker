import { dialogState, showConfirm } from "@/shared/composables/useDialog"
import { hasOpenOverlay } from "@/shared/composables/useBackStack"
import { logEvent } from "@/shared/composables/useAnalytics"
import { supportOpen } from "@/features/support/composables/useSupport"
import { OTHER_APP, OTHER_APP_PROMPT as P, otherAppPromptDue } from "@/shared/constants"
import { i18n } from "@/shared/i18n"
import { currentAnnouncement } from "./useAnnouncements"

const LAUNCHES_KEY = "invictus_other_app_launches"
const LAST_PROMPT_KEY = "invictus_other_app_last_prompt"
const DECLINES_KEY = "invictus_other_app_declines"
const OPENED_KEY = "invictus_other_app_opened"
const PROMPT_DELAY_MS = 30_000

export type OtherAppSource = "about" | "prompt"

function read(key: string): number {
  try {
    return Number(localStorage.getItem(key)) || 0
  } catch {
    return 0
  }
}

function write(key: string, value: number): boolean {
  try {
    localStorage.setItem(key, String(value))
    return true
  } catch {
    return false
  }
}

/** Opens the other game's Play Store page; once someone has gone there, the prompt stops. */
export function openOtherApp(source: OtherAppSource) {
  void logEvent("other_app_open", { source })
  write(OPENED_KEY, 1)
  window.open(OTHER_APP.url, "_blank", "noopener")
}

/**
 * Now and then (the 6th launch, then every 12th, a week apart at least) suggests
 * the other Invictus game. It stops for good once the store page has been opened
 * or the suggestion has been turned down twice, and waits its turn behind
 * anything else already on screen.
 */
export function scheduleOtherAppPrompt() {
  const launches = read(LAUNCHES_KEY) + 1
  if (!write(LAUNCHES_KEY, launches)) return
  if (read(OPENED_KEY) || read(DECLINES_KEY) >= P.maxDeclines) return
  if (!otherAppPromptDue(launches)) return
  if (Date.now() - read(LAST_PROMPT_KEY) < P.cooldownMs) return

  setTimeout(async () => {
    if (dialogState.visible || hasOpenOverlay() || supportOpen.value || currentAnnouncement.value)
      return
    if (!write(LAST_PROMPT_KEY, Date.now())) return
    const t = i18n.global.t
    void logEvent("other_app_prompt_shown", { launch: launches })
    const yes = await showConfirm(t("settings.otherApp.prompt", { name: OTHER_APP.name }), {
      confirmLabel: t("settings.otherApp.get"),
    })
    void logEvent("other_app_prompt_answer", { accepted: yes })
    if (yes) openOtherApp("prompt")
    else write(DECLINES_KEY, read(DECLINES_KEY) + 1)
  }, PROMPT_DELAY_MS)
}
