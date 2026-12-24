import { computed, ref } from "vue"
import { Capacitor } from "@capacitor/core"
import { logEvent } from "@/composables/useAnalytics"
import { showAlert, showConfirm } from "@/composables/useDialog"
import { i18n } from "@/i18n"
import { showRewardedAd, startAdFree } from "@/lib/admob"
import { adConfig } from "@/lib/remoteConfig"
import { useProStore } from "../store"

// Shares the "Support Rewarded" unit until Pro has one of its own in the AdMob console.
const PRO_REWARDED_AD_UNIT_ID = "ca-app-pub-5867331300737777/4331535703"

export type ProSource = "settings" | "theme" | "color" | "poster"

const loading = ref(false)

/** The way into Pro: one rewarded ad, asked for by the user, turns it on for a day. */
export function usePro() {
  const pro = useProStore()
  const t = i18n.global.t
  /** Rewarded ads only exist in the Android app. */
  const available = Capacitor.isNativePlatform()

  const pitch = computed(() =>
    t("pro.pitch", { hours: adConfig.ad_pro_hours, adFree: adConfig.ad_pro_ad_free_hours })
  )

  /** Shows the ad. True once Pro is on; closing the ad early just leaves it off. */
  async function unlock(source: ProSource): Promise<boolean> {
    if (pro.active) return true
    if (loading.value) return false
    if (!available) {
      await showAlert(t("pro.androidOnly"))
      return false
    }
    loading.value = true
    void logEvent("pro_ad_tap", { source })
    try {
      const result = await showRewardedAd(PRO_REWARDED_AD_UNIT_ID)
      void logEvent("pro_ad_result", { source, result })
      if (result === "rewarded") {
        pro.grant(adConfig.ad_pro_hours)
        startAdFree()
        return true
      }
      if (result === "failed") await showAlert(t("pro.failed"))
      return false
    } finally {
      loading.value = false
    }
  }

  /** For a locked control: says what the ad gives before showing it. */
  async function ask(source: ProSource): Promise<boolean> {
    if (pro.active) return true
    if (!available) return unlock(source)
    void logEvent("pro_offer_shown", { source })
    if (!(await showConfirm(pitch.value, { confirmLabel: t("pro.unlock") }))) return false
    return unlock(source)
  }

  return { pro, available, loading, pitch, unlock, ask }
}
