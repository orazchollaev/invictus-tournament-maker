<script setup lang="ts">
/** The app's accent: ready-made colours, and any other one with Pro. */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { Lock, Pipette } from "@lucide/vue"
import { AppColorPicker, AppIcon } from "@/shared/ui"
import { usePro } from "@/features/pro/composables/usePro"
import { useSettingsStore } from "@/data/settings/store"

const { t } = useI18n()
const settings = useSettingsStore()
const { pro, ask } = usePro()

/* Must stay in sync with --accent in assets/style/variables.css: picking
   this swatch clears the override rather than writing the same value. */
const DEFAULT_COLOR = "#0b7264"

/* Held at a common depth so no swatch reads as louder than the rest, and
   spread far enough apart in hue that none of them reads as a near-miss of
   the teal default. */
const COLOR_PRESETS = [
  DEFAULT_COLOR,
  "#2f6fb5",
  "#8a3fa0",
  "#b8336a",
  "#c2452c",
  "#c07a17",
  "#3f7a2e",
  "#4a5560",
]

/** What the colour is right now: a Pro theme or a free-picked colour keeps its own, apart from the free setting. */
const currentColor = computed(
  () => pro.activeColor ?? (pro.activeTheme ? null : settings.primaryColor)
)

function isSelected(c: string) {
  return currentColor.value === (c === DEFAULT_COLOR ? null : c)
}

function selectColor(c: string) {
  const color = c === DEFAULT_COLOR ? null : c
  if (pro.activeTheme) {
    pro.color = color
    return
  }
  pro.color = null
  settings.primaryColor = color
}

const pickerOpen = ref(false)

async function togglePicker() {
  if (pickerOpen.value) pickerOpen.value = false
  else pickerOpen.value = await ask("color")
}
</script>

<template>
  <div class="colors">
    <button
      v-for="c in COLOR_PRESETS"
      :key="c"
      type="button"
      class="color"
      :style="{ '--color': c }"
      :aria-label="c"
      :aria-pressed="isSelected(c)"
      @click="selectColor(c)"
    />
    <button
      type="button"
      class="color color--any"
      :title="t('pro.anyColor')"
      :aria-label="t('pro.anyColor')"
      :aria-expanded="pickerOpen"
      :aria-pressed="!!pro.activeColor && !COLOR_PRESETS.includes(pro.activeColor)"
      @click="togglePicker"
    >
      <AppIcon :icon="pro.active ? Pipette : Lock" size="sm" />
    </button>
  </div>
  <AppColorPicker
    v-if="pickerOpen && pro.active"
    :model-value="pro.color ?? DEFAULT_COLOR"
    :presets="[]"
    @update:model-value="pro.color = $event"
  />
</template>

<style scoped>
.colors {
  display: grid;
  grid-template-columns: repeat(9, minmax(0, 36px));
  justify-content: space-between;
  gap: var(--sp-2);
  max-width: 420px;
}
.color {
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--color);
  cursor: pointer;
}
.color:hover {
  background: var(--color);
}
.color--any,
.color--any:hover {
  background: var(--fill-1);
  color: var(--text);
}
.color[aria-pressed="true"] {
  outline: 2px solid var(--text);
  outline-offset: 2px;
}
.color:focus-visible {
  border-radius: 50%;
  box-shadow: var(--focus-ring);
}
</style>
