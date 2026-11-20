<script setup lang="ts">
import { computed } from "vue"
import { useSettingsStore } from "../store"
import { useI18n } from "vue-i18n"
import { Swords } from "@lucide/vue"
import { AppCard, AppField, AppIcon, AppButtonGroup } from "@/components/ui"

const { t } = useI18n()
const settings = useSettingsStore()

const legOptions = computed(() => [
  { value: "single", label: t("common.single") },
  { value: "double", label: t("common.double") },
])
</script>

<template>
  <AppCard padding="md">
    <template #title>
      <AppIcon :icon="Swords" size="md" />
      {{ t("settings.matchDefaults.title") }}
    </template>

    <p class="section-intro">{{ t("settings.matchDefaults.intro") }}</p>

    <AppField layout="split" :label="t('settings.matchDefaults.groupStage.label')">
      <AppButtonGroup v-model="settings.groupLegMode" :options="legOptions" />
    </AppField>

    <AppField layout="split" :label="t('settings.matchDefaults.knockoutRounds.label')">
      <AppButtonGroup v-model="settings.knockoutLegMode" :options="legOptions" />
    </AppField>

    <AppField layout="split" :label="t('settings.matchDefaults.final.label')">
      <AppButtonGroup v-model="settings.finalLegMode" :options="legOptions" />
    </AppField>
  </AppCard>
</template>
