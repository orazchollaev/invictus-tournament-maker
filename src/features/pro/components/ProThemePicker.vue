<script setup lang="ts">
/** The Pro themes, each drawn in its own colours. A tap without Pro offers the ad first. */
import { useI18n } from "vue-i18n"
import { Lock } from "@lucide/vue"
import { AppIcon } from "@/shared/ui"
import { logEvent } from "@/shared/composables/useAnalytics"
import { usePro } from "../composables/usePro"
import { PRO_THEMES } from "@/data/pro/constants"
import type { ProTheme } from "@/data/pro/types"

const { t } = useI18n()
const { pro, ask } = usePro()
const themes = Object.keys(PRO_THEMES) as ProTheme[]

async function pick(theme: ProTheme) {
  if (!(await ask("theme"))) return
  pro.theme = theme
  // The theme's own accent first; a colour can be picked on top of it after.
  pro.color = null
  void logEvent("pro_theme", { theme })
}
</script>

<template>
  <div class="themes">
    <button
      v-for="theme in themes"
      :key="theme"
      type="button"
      class="theme"
      :aria-pressed="pro.activeTheme === theme"
      @click="pick(theme)"
    >
      <span class="theme-swatch" :data-pro-theme="theme">
        <span class="theme-card"><span class="theme-accent" /></span>
        <AppIcon v-if="!pro.active" :icon="Lock" size="xs" class="theme-lock" />
      </span>
      <span class="theme-name">{{ t(`pro.names.${theme}`) }}</span>
    </button>
  </div>
</template>

<style scoped>
.themes {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
  gap: var(--sp-3) var(--sp-2);
  width: 100%;
}
.theme {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-1);
  padding: 0;
  border: none;
  background: none;
  cursor: pointer;
}
.theme-swatch {
  position: relative;
  display: block;
  width: 100%;
  height: 52px;
  padding: var(--sp-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg);
}
.theme[aria-pressed="true"] .theme-swatch {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.theme-card {
  display: block;
  height: 100%;
  padding: var(--sp-2);
  border-radius: 6px;
  background: var(--surface);
}
.theme-accent {
  display: block;
  width: 60%;
  height: 8px;
  border-radius: var(--radius-pill);
  background: var(--accent);
}
.theme-lock {
  position: absolute;
  inset-block-end: 6px;
  inset-inline-end: 6px;
  color: var(--text-muted);
}
.theme-name {
  font-size: var(--fs-xs);
  text-align: center;
  color: var(--text-muted);
}
.theme[aria-pressed="true"] .theme-name {
  color: var(--text);
}
</style>
