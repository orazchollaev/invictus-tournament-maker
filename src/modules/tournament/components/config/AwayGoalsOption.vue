<script setup lang="ts">
/**
 * The away-goals rule for two-legged ties. Never locks: changing it only
 * reaches ties still to be decided, so a settled tie keeps its winner.
 */
import { useI18n } from "vue-i18n"
import { AppCard, AppToggleRow } from "@/components/ui"

const awayGoals = defineModel<boolean>({ required: true })

const { t } = useI18n()
</script>

<template>
  <AppCard variant="outlined" padding="md">
    <AppToggleRow
      v-model="awayGoals"
      :label="t('tournament.settingsPage.awayGoals.label')"
      :hint="t('tournament.settingsPage.awayGoals.hint')"
    />
  </AppCard>
</template>
