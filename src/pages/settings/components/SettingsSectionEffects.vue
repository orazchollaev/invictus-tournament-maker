<script setup lang="ts">
import { computed } from "vue"
import { useSettingsStore } from "@/data/settings/store"
import type { LiveMatchSpeed } from "@/data/settings/types"
import { useI18n } from "vue-i18n"
import { AppCard, AppField, AppButtonGroup, AppToggle } from "@/shared/ui"
import { markWinterAnswered, useWinter } from "@/features/winter/composables/useWinter"

const { t } = useI18n()
const settings = useSettingsStore()
// The switch exists only in the season it controls (20 November – 9 January).
const { inSeason } = useWinter()

const speedOptions = computed(() =>
  ([1, 2, 4, 10] as const).map((value) => ({
    value: String(value),
    label: t("liveMatch.speedOption", { value }),
  }))
)
</script>

<template>
  <AppCard padding="md" :title="t('settings.effects.title')">
    <AppField v-if="inSeason" layout="split" :label="t('settings.winter.label')">
      <AppToggle
        v-model="settings.winterEffects"
        :aria-label="t('settings.winter.label')"
        @update:model-value="markWinterAnswered"
      />
    </AppField>

    <AppField layout="split" :label="t('settings.display.confetti.label')">
      <AppToggle
        v-model="settings.confettiOnWin"
        :aria-label="t('settings.display.confetti.label')"
      />
    </AppField>

    <AppField layout="split" :label="t('liveMatch.settingsLabel')">
      <AppButtonGroup
        :model-value="String(settings.liveMatchSpeed)"
        :options="speedOptions"
        size="xs"
        @update:model-value="(v) => (settings.liveMatchSpeed = Number(v) as LiveMatchSpeed)"
      />
    </AppField>

    <AppField layout="split" :label="t('drawCeremony.settingsLabel')">
      <AppToggle v-model="settings.drawCeremony" :aria-label="t('drawCeremony.settingsLabel')" />
    </AppField>
  </AppCard>
</template>
