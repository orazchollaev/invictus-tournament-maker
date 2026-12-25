<script setup lang="ts">
import { useSettingsStore } from "@/data/settings/store"
import { useI18n } from "vue-i18n"
import { AppCard, AppField } from "@/shared/ui"
import TiebreakerOrderList from "@/features/format/components/TiebreakerOrderList.vue"

const { t } = useI18n()
const settings = useSettingsStore()
</script>

<template>
  <AppCard padding="md" :title="t('settings.tableRules.title')">
    <AppField layout="stack" :label="t('settings.tableRules.tiebreaker.label')">
      <TiebreakerOrderList v-model="settings.tiebreaker" />
    </AppField>
  </AppCard>
</template>
