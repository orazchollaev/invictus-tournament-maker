import { computed, watch } from "vue"
import { useStatusBar } from "./useStatusBar"
import { useSettingsStore } from "@/data/settings/store"
import { applyAccent } from "@/data/settings/accent"
import { PRO_THEMES } from "@/data/pro/constants"
import { useProStore } from "@/data/pro/store"
import { needsDarkText } from "../utils/color"

/**
 * Lays the Pro theme, colour and font over the free ones on <html>. The settings store
 * applies its own first; this runs after it (`post`) and has the last word, so
 * when the pass ends the free look is simply what is left.
 */
export function useProAppearance() {
  const settings = useSettingsStore()
  const pro = useProStore()
  const { setTheme } = useStatusBar()

  const base = computed(() => (pro.activeTheme ? PRO_THEMES[pro.activeTheme] : settings.theme))
  // A Pro theme brings its own accent; the free colour would clash with most of them.
  const accent = computed(() => pro.activeColor ?? (pro.activeTheme ? null : settings.primaryColor))

  watch(
    [base, () => pro.activeTheme, accent, () => pro.activeColor, () => settings.theme],
    () => {
      const root = document.documentElement
      root.setAttribute("data-theme", base.value)
      if (pro.activeTheme) root.setAttribute("data-pro-theme", pro.activeTheme)
      else root.removeAttribute("data-pro-theme")
      applyAccent(accent.value)
      if (pro.activeColor)
        root.style.setProperty(
          "--on-accent",
          needsDarkText(pro.activeColor) ? "var(--ink-dark)" : "var(--ink-light)"
        )
      else root.style.removeProperty("--on-accent")
    },
    { immediate: true, flush: "post" }
  )
  watch(
    () => pro.activeFont,
    (font) => {
      if (font) document.documentElement.setAttribute("data-pro-font", font)
      else document.documentElement.removeAttribute("data-pro-font")
    },
    { immediate: true }
  )
  watch(base, setTheme, { immediate: true })
}
