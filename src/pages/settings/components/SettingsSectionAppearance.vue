<script setup lang="ts">
import { computed, ref } from "vue"
import { useSettingsStore } from "@/data/settings/store"
import type { Theme } from "@/data/settings/store"
import { useI18n } from "vue-i18n"
import { Lock, Pipette } from "@lucide/vue"
import { AppCard, AppColorPicker, AppField, AppButtonGroup, AppIcon } from "@/shared/ui"
import ProThemePicker from "@/features/pro/components/ProThemePicker.vue"
import { usePro } from "@/features/pro/composables/usePro"

const { t } = useI18n()
const settings = useSettingsStore()
const { pro, ask } = usePro()

const themes = computed<{ value: Theme; label: string }[]>(() => [
  { value: "light", label: t("settings.appearance.theme.light") },
  { value: "dark", label: t("settings.appearance.theme.dark") },
])

/** Empty while a Pro theme is on, so neither free one reads as selected. */
const theme = computed({
  get: () => (pro.activeTheme ? "" : settings.theme),
  set: (value: string) => {
    settings.theme = value as Theme
    pro.theme = null
  },
})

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
  <AppCard padding="md" :title="t('settings.appearance.title')">
    <AppField layout="split" :label="t('settings.appearance.theme.label')">
      <AppButtonGroup v-model="theme" :options="themes" />
    </AppField>

    <AppField layout="stack" :label="t('pro.themes')">
      <ProThemePicker />
    </AppField>

    <AppField layout="split" :label="t('settings.appearance.primaryColor.label')">
      <div class="presets">
        <button
          v-for="c in COLOR_PRESETS"
          :key="c"
          class="swatch"
          :class="{ selected: isSelected(c) }"
          :style="{ background: c }"
          :title="c"
          type="button"
          @click="selectColor(c)"
        />
        <button
          class="swatch swatch--any"
          :class="{ selected: !!pro.activeColor && !COLOR_PRESETS.includes(pro.activeColor) }"
          :title="t('pro.anyColor')"
          :aria-label="t('pro.anyColor')"
          :aria-expanded="pickerOpen"
          type="button"
          @click="togglePicker"
        >
          <AppIcon :icon="pro.active ? Pipette : Lock" size="xs" />
        </button>
      </div>
    </AppField>

    <AppField v-if="pickerOpen && pro.active" layout="stack" :label="t('pro.anyColor')">
      <AppColorPicker
        :model-value="pro.color ?? DEFAULT_COLOR"
        @update:model-value="pro.color = $event"
      />
    </AppField>
  </AppCard>
</template>

<style scoped>
.presets {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.swatch {
  width: 26px;
  aspect-ratio: 1;
  border-radius: var(--radius);
  border: 2px solid transparent;
  cursor: pointer;
  padding: 0;
  transition:
    transform 0.1s,
    border-color 0.1s;
  outline: none;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.15) inset;
}
.swatch--any {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--fill-2);
  color: var(--text);
}
.swatch:hover {
  transform: scale(1.12);
}
.swatch.selected {
  border-color: var(--text);
  transform: scale(1.1);
}
</style>
