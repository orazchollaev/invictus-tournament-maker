<script setup lang="ts">
import { useSettingsStore } from "../store"
import { useI18n } from "vue-i18n"
import { AppCard, AppField } from "@/components/ui"
import { TiebreakerOrderList } from "@/modules/tournament/components/config"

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
