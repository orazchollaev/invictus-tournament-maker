<script setup lang="ts">
/** The app's font: the free one, and the Pro ones. A tap on those without Pro offers the ad first. */
import { Lock } from "@lucide/vue"
import { AppIcon } from "@/shared/ui"
import { logEvent } from "@/shared/composables/useAnalytics"
import { usePro } from "../composables/usePro"
import { PRO_FONTS } from "@/data/pro/constants"
import type { ProFont } from "@/data/pro/types"

const { pro, ask } = usePro()
const fonts = Object.entries(PRO_FONTS) as [ProFont, string][]

async function pick(font: ProFont) {
  if (!(await ask("font"))) return
  pro.font = font
  void logEvent("pro_font", { font })
}
</script>

<template>
  <div class="fonts">
    <button
      type="button"
      class="font font--free"
      :aria-pressed="!pro.activeFont"
      @click="pro.font = null"
    >
      <span class="sample" aria-hidden="true">Aa</span>
      IBM Plex Sans
    </button>
    <button
      v-for="[font, name] in fonts"
      :key="font"
      type="button"
      class="font"
      :data-pro-font="font"
      :aria-pressed="pro.activeFont === font"
      @click="pick(font)"
    >
      <span class="sample" aria-hidden="true">Aa</span>
      {{ name }}
      <AppIcon v-if="!pro.active" :icon="Lock" size="xs" class="lock" />
    </button>
  </div>
</template>

<style scoped>
.fonts {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
  gap: var(--sp-2);
  width: 100%;
}
.font,
.font:hover {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--sp-1);
  padding: var(--sp-3);
  border: 0;
  border-radius: var(--radius);
  background: var(--fill-1);
  box-shadow: none;
  color: var(--text);
  font-family: var(--font);
  font-size: var(--fs-sm);
  font-weight: 600;
}
/* Its own face, whichever Pro font the page is set in. */
.font--free {
  --font: "IBM Plex Sans Variable", sans-serif;
}
.sample {
  font-size: var(--fs-2xl);
  font-weight: 700;
  line-height: 1.1;
}
.font[aria-pressed="true"] {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.font:focus-visible {
  box-shadow: var(--focus-ring);
}
.lock {
  position: absolute;
  inset-block-start: var(--sp-3);
  inset-inline-end: var(--sp-3);
  color: var(--text-muted);
}
</style>
