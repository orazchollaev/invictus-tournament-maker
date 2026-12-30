<script setup lang="ts">
/** Points for a win, a draw and a loss in a new tournament. */
import { useI18n } from "vue-i18n"
import { AppNumberInput } from "@/shared/ui"
import { useSettingsStore } from "@/data/settings/store"

const { t } = useI18n()
const settings = useSettingsStore()

const POINTS = ["winPoints", "drawPoints", "lossPoints"] as const
</script>

<template>
  <div class="points">
    <div
      v-for="key in POINTS"
      :key="key"
      class="point"
      role="group"
      :aria-label="t(`settings.newTournament.scoring.${key}`)"
    >
      <span>{{ t(`settings.newTournament.scoring.${key}`) }}</span>
      <AppNumberInput v-model="settings[key]" :min="0" :max="10" />
    </div>
  </div>
</template>

<style scoped>
.points {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-3);
  justify-content: space-between;
  max-width: 420px;
}
.point {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-1);
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
</style>
