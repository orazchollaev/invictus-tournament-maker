<script setup lang="ts">
/**
 * "Draw each round": the next round is drawn from the winners once a round is
 * over, instead of following the bracket path. Never locks — a round already
 * paired keeps its pairing, only rounds still waiting follow the change.
 */
import { useI18n } from "vue-i18n"
import { AppCard, AppToggleRow } from "@/components/ui"

const redrawRounds = defineModel<boolean>({ required: true })

const { t } = useI18n()
</script>

<template>
  <AppCard variant="outlined" padding="md">
    <AppToggleRow v-model="redrawRounds" :label="t('redraw.label')" :hint="t('redraw.hint')" />
  </AppCard>
</template>
