<script setup lang="ts">
import { computed } from "vue"
import { useSettingsStore } from "../store"
import { useI18n } from "vue-i18n"
import { ListOrdered } from "@lucide/vue"
import { AppCard, AppField, AppIcon, AppButtonGroup } from "@/components/ui"

const { t } = useI18n()
const settings = useSettingsStore()

const tiebreakerOptions = computed(() => [
  { value: "head-to-head", label: t("settings.tableRules.tiebreaker.h2hShort") },
  { value: "goal-diff", label: t("settings.tableRules.tiebreaker.goalDiffShort") },
])
</script>

<template>
  <AppCard padding="md">
    <template #title>
      <AppIcon :icon="ListOrdered" size="md" />
      {{ t("settings.tableRules.title") }}
    </template>

    <AppField layout="split" :label="t('settings.tableRules.tiebreaker.label')">
      <AppButtonGroup v-model="settings.tiebreaker" :options="tiebreakerOptions" />
    </AppField>
  </AppCard>
</template>
