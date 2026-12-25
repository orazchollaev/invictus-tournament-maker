<script setup lang="ts">
import { computed } from "vue"
import { useSettingsStore } from "@/data/settings/store"
import { useI18n } from "vue-i18n"
import { AppCard, AppField, AppButtonGroup } from "@/shared/ui"

const { t } = useI18n()
const settings = useSettingsStore()

const bracketQualityOptions = computed(() => [
  { value: "high", label: t("settings.graphics.bracketQuality.high") },
  { value: "low", label: t("settings.graphics.bracketQuality.low") },
])
</script>

<template>
  <AppCard padding="md" :title="t('settings.graphics.title')">
    <AppField layout="split" :label="t('settings.graphics.bracketQuality.label')">
      <AppButtonGroup v-model="settings.bracketQuality" :options="bracketQualityOptions" />
    </AppField>
  </AppCard>
</template>
