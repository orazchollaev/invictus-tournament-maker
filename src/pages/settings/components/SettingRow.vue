<script setup lang="ts">
/**
 * One setting with its live control, the same on its page and in the search
 * results.
 */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { ChevronRight } from "@lucide/vue"
import { AppButton, AppButtonGroup, AppIcon, AppSlider, AppToggle } from "@/shared/ui"
import { useMusicStore } from "@/data/music/store"
import { useProStore } from "@/data/pro/store"
import { useSettingsStore } from "@/data/settings/store"
import TiebreakerOrderList from "@/features/format/components/TiebreakerOrderList.vue"
import ProFontPicker from "@/features/pro/components/ProFontPicker.vue"
import ProThemePicker from "@/features/pro/components/ProThemePicker.vue"
import { markWinterAnswered } from "@/features/winter/composables/useWinter"
import type { SettingItem } from "../utils/settingsIndex"
import { useDataManagement } from "../composables/useDataManagement"
import { useSettingActions } from "../composables/useSettingActions"
import SettingLiveEvents from "./SettingLiveEvents.vue"
import SettingMarketAccount from "./SettingMarketAccount.vue"
import SettingPoints from "./SettingPoints.vue"
import SettingPrimaryColor from "./SettingPrimaryColor.vue"

const props = defineProps<{ item: SettingItem; highlighted?: boolean }>()

const { t } = useI18n()
const settings = useSettingsStore()
const music = useMusicStore()
const pro = useProStore()
const { run, valueOf } = useSettingActions()
const { exportData, importData } = useDataManagement()

/** The stored value behind the row's id; "music." ids live in the music store. */
const value = computed({
  get: () => {
    const { id } = props.item
    // Empty while a Pro theme is on, so neither free one reads as selected.
    if (id === "theme" && pro.activeTheme) return ""
    if (id.startsWith("music.")) return Reflect.get(music, id.slice(6))
    return Reflect.get(settings, id)
  },
  set: (next: unknown) => {
    const { id } = props.item
    if (id === "theme") pro.theme = null
    if (id === "winterEffects") markWinterAnswered()
    if (id.startsWith("music.")) Reflect.set(music, id.slice(6), next)
    else Reflect.set(settings, id, next)
  },
})

function choose(next: string) {
  value.value = typeof value.value === "number" ? Number(next) : next
}

const disabled = computed(
  () => props.item.type === "toggle" && !!props.item.needs && !settings[props.item.needs]
)
const below = computed(() => props.item.type === "range" || props.item.type === "custom")
const options = computed(() =>
  props.item.type === "options"
    ? props.item.options.map((o) => ({ value: o.value, label: t(o.label, o.args ?? {}) }))
    : []
)
</script>

<template>
  <button
    v-if="item.type === 'action'"
    type="button"
    class="row"
    :class="{ 'row--danger': item.danger, 'row--hit': highlighted }"
    @click="run(item.id)"
  >
    <AppIcon v-if="item.icon" :icon="item.icon" size="md" class="lead" />
    <span class="text">
      <span class="label">{{ t(item.label) }}</span>
      <span v-if="item.desc" class="desc">{{ t(item.desc) }}</span>
    </span>
    <span v-if="valueOf(item.id)" class="value">{{ valueOf(item.id) }}</span>
    <AppIcon :icon="ChevronRight" size="sm" class="chevron" />
  </button>

  <div
    v-else
    class="row"
    :class="{
      'row--below': below,
      'row--wide': item.type === 'options' && item.wide,
      'row--toggle': item.type === 'toggle' && !disabled,
      'row--off': disabled,
      'row--hit': highlighted,
    }"
    @click="item.type === 'toggle' && !disabled && (value = !value)"
  >
    <span class="text">
      <span class="label">
        {{ t(item.label) }}
        <span v-if="item.type === 'range'" class="value">{{ t(item.word(Number(value))) }}</span>
      </span>
      <span v-if="item.desc" class="desc">{{ t(item.desc) }}</span>
    </span>

    <AppToggle
      v-if="item.type === 'toggle'"
      :model-value="Boolean(value)"
      :disabled="disabled"
      :aria-label="t(item.label)"
      @update:model-value="value = $event"
      @click.stop
    />
    <AppButtonGroup
      v-else-if="item.type === 'options'"
      :model-value="String(value)"
      :options="options"
      :aria-label="t(item.label)"
      class="options"
      @update:model-value="choose"
    />
    <div v-else-if="item.type === 'range'" class="range">
      <AppSlider
        :model-value="Number(value)"
        :min="item.min"
        :max="item.max"
        :step="item.step"
        :aria-label="t(item.label)"
        @update:model-value="value = $event"
      />
      <span class="number">{{ value }}</span>
    </div>
    <SettingPrimaryColor v-else-if="item.id === 'primaryColor'" />
    <ProThemePicker v-else-if="item.id === 'proThemes'" />
    <ProFontPicker v-else-if="item.id === 'proFonts'" />
    <SettingLiveEvents v-else-if="item.id === 'liveEventFilter'" />
    <SettingPoints v-else-if="item.id === 'points'" />
    <TiebreakerOrderList v-else-if="item.id === 'tiebreaker'" v-model="settings.tiebreaker" />
    <SettingMarketAccount v-else-if="item.id === 'account'" />
    <div v-else class="pair">
      <AppButton size="md" @click="exportData">{{ t("common.export") }}</AppButton>
      <AppButton size="md" @click="importData">{{ t("common.import") }}</AppButton>
    </div>
  </div>
</template>

<style scoped>
.row {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  width: 100%;
  min-height: 56px;
  padding: var(--sp-2) var(--sp-4);
  border: 0;
  border-radius: 0;
  background: none;
  font-family: var(--font-ui);
  font-size: var(--fs-base);
  font-weight: 400;
  text-align: start;
  color: var(--text);
}
.row + .row::before {
  content: "";
  position: absolute;
  top: 0;
  inset-inline: var(--sp-4) 0;
  height: 1px;
  background: var(--border-light);
}
.row--below {
  flex-direction: column;
  align-items: stretch;
  gap: var(--sp-2);
  padding-block: var(--sp-3);
}
.row--toggle,
button.row {
  cursor: pointer;
}
button.row:hover {
  background: none;
}
button.row:active {
  background: var(--fill-1);
}
button.row:focus-visible {
  box-shadow: inset var(--focus-ring);
}
.row--off .text {
  opacity: 0.45;
}
.row--hit {
  animation: hit 1.8s var(--ease);
}
@keyframes hit {
  0%,
  60% {
    background: var(--accent-subtle);
  }
}

.text {
  flex: 1;
  min-width: 0;
}
.label {
  display: flex;
  justify-content: space-between;
  gap: var(--sp-3);
  font-weight: 600;
  line-height: 1.35;
}
.desc {
  display: block;
  margin-top: 2px;
  font-size: var(--fs-sm);
  line-height: 1.4;
  color: var(--text-muted);
  white-space: pre-line;
}
.value {
  flex-shrink: 0;
  font-weight: 500;
  color: var(--text-muted);
}
.lead {
  flex-shrink: 0;
  color: var(--accent);
}
.chevron {
  flex-shrink: 0;
  color: var(--text-muted);
}
.row--danger .label {
  color: var(--danger);
}

.options {
  flex-shrink: 0;
}
.range {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}
.number {
  min-width: 28px;
  text-align: end;
  font-variant-numeric: tabular-nums;
  color: var(--text-muted);
}
.pair {
  display: flex;
  gap: var(--sp-2);
}
.pair > * {
  flex: 1;
}

@media (max-width: 600px) {
  .row--wide {
    flex-direction: column;
    align-items: stretch;
    gap: var(--sp-2);
    padding-block: var(--sp-3);
  }
  .row--wide .options {
    display: flex;
  }
  .row--wide .options :deep(button) {
    flex: 1;
    justify-content: center;
    padding-inline: var(--sp-1);
  }
}
@media (min-width: 601px) {
  .pair {
    max-width: 420px;
  }
}
</style>
