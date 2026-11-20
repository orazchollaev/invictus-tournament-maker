<script setup lang="ts">
import { useSettingsStore } from "../store"
import { useI18n } from "vue-i18n"
import { ListOrdered } from "@lucide/vue"
import { AppCard, AppField, AppIcon } from "@/components/ui"
import { TiebreakerOrderList } from "@/modules/tournament/components/config"

const { t } = useI18n()
const settings = useSettingsStore()
</script>

<template>
  <AppCard padding="md">
    <template #title>
      <AppIcon :icon="ListOrdered" size="md" />
      {{ t("settings.tableRules.title") }}
    </template>

    <AppField layout="stack" :label="t('settings.tableRules.tiebreaker.label')">
      <TiebreakerOrderList v-model="settings.tiebreaker" />
    </AppField>
  </AppCard>
</template>
