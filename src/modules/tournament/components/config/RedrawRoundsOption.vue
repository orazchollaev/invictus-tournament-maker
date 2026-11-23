<script setup lang="ts">
/**
 * "Draw each round": the next round is drawn from the winners once a round is
 * over, instead of following the bracket path. Never locks — a round already
 * paired keeps its pairing, only rounds still waiting follow the change.
 */
import { useI18n } from "vue-i18n"
import { AppCard, AppToggle } from "@/components/ui"

const redrawRounds = defineModel<boolean>({ required: true })

const { t } = useI18n()
</script>

<template>
  <AppCard variant="outlined" padding="md">
    <div class="form-option form-option--clickable" @click="redrawRounds = !redrawRounds">
      <div class="form-option-text">
        <span class="form-option-label">{{ t("redraw.label") }}</span>
        <span class="form-option-hint">{{ t("redraw.hint") }}</span>
      </div>
      <AppToggle v-model="redrawRounds" :aria-label="t('redraw.label')" @click.stop />
    </div>
  </AppCard>
</template>
