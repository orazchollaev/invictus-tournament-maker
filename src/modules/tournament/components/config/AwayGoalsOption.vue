<script setup lang="ts">
/**
 * The away-goals rule for two-legged ties. Never locks: changing it only
 * reaches ties still to be decided, so a settled tie keeps its winner.
 */
import { useI18n } from "vue-i18n"
import { AppCard, AppToggle } from "@/components/ui"

const awayGoals = defineModel<boolean>({ required: true })

const { t } = useI18n()
</script>

<template>
  <AppCard variant="outlined" padding="md">
    <div class="form-option form-option--clickable" @click="awayGoals = !awayGoals">
      <div class="form-option-text">
        <span class="form-option-label">{{ t("tournament.settingsPage.awayGoals.label") }}</span>
        <span class="form-option-hint">{{ t("tournament.settingsPage.awayGoals.hint") }}</span>
      </div>
      <AppToggle
        v-model="awayGoals"
        :aria-label="t('tournament.settingsPage.awayGoals.label')"
        @click.stop
      />
    </div>
  </AppCard>
</template>
