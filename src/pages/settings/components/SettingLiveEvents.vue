<script setup lang="ts">
/** Which events a match's timeline shows, as chips that turn on and off. */
import { useI18n } from "vue-i18n"
import { Check } from "@lucide/vue"
import { AppIcon } from "@/shared/ui"
import { useSettingsStore } from "@/data/settings/store"
import type { MatchEventType } from "@/domain/types/tournament"

const { t } = useI18n()
const settings = useSettingsStore()

const EVENTS: MatchEventType[] = ["goal", "penGoal", "ownGoal", "penMiss", "yellow", "red", "sub"]
</script>

<template>
  <div class="chips">
    <button
      v-for="type in EVENTS"
      :key="type"
      type="button"
      class="chip"
      :aria-pressed="settings.liveEventFilter[type]"
      @click="settings.liveEventFilter[type] = !settings.liveEventFilter[type]"
    >
      <AppIcon v-if="settings.liveEventFilter[type]" :icon="Check" size="xs" />
      {{ t(`matchStats.events.${type}`) }}
    </button>
  </div>
</template>

<style scoped>
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2);
}
.chip {
  display: flex;
  align-items: center;
  gap: var(--sp-1);
  min-height: 36px;
  padding: 0 var(--sp-3);
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--fill-1);
  font-family: var(--font-ui);
  font-size: var(--fs-sm);
  font-weight: 500;
  color: var(--text-muted);
  cursor: pointer;
}
.chip[aria-pressed="true"] {
  background: var(--accent-subtle);
  font-weight: 600;
  color: var(--text);
}
.chip[aria-pressed="true"] :deep(svg) {
  color: var(--accent);
}
.chip:focus-visible {
  border-radius: var(--radius-pill);
  box-shadow: var(--focus-ring);
}
</style>
