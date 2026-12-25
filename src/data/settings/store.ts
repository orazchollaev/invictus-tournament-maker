import { defineStore } from "pinia"
import { assignRefs, refsOf } from "@/shared/composables/refsOf"
import { defaultSettings } from "./defaults"
import { useSettingsEffects } from "./effects"

export const useSettingsStore = defineStore("settings", () => {
  const settings = refsOf(defaultSettings())
  useSettingsEffects(settings)

  function resetAll() {
    assignRefs(settings, { ...defaultSettings(), onboardingSeen: settings.onboardingSeen.value })
  }

  return { ...settings, resetAll }
})
