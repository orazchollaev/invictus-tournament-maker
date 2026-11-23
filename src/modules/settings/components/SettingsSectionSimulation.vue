<script setup lang="ts">
import { computed } from "vue"
import { useSettingsStore } from "../store"
import { useI18n } from "vue-i18n"
import { Dices } from "@lucide/vue"
import { AppCard, AppChip, AppField, AppIcon, AppNumberInput, AppToggle } from "@/components/ui"

const { t } = useI18n()
const settings = useSettingsStore()

const homeAdvantageLabel = computed(() => {
  const v = settings.homeAdvantage
  if (v === 0) return t("settings.simulation.homeAdvantage.neutral")
  if (v <= 4) return t("settings.simulation.homeAdvantage.slight")
  if (v <= 8) return t("settings.simulation.homeAdvantage.moderate")
  if (v <= 14) return t("settings.simulation.homeAdvantage.strong")
  return t("settings.simulation.homeAdvantage.dominant")
})

const surpriseFactorLabel = computed(() => {
  const v = settings.surpriseFactor
  if (v === 0) return t("settings.simulation.surpriseFactor.predictable")
  if (v === 100) return t("settings.simulation.surpriseFactor.pureLuck")
  if (v < 40) return t("settings.simulation.surpriseFactor.mostlySkill")
  if (v > 60) return t("settings.simulation.surpriseFactor.upsetHeavy")
  return t("settings.simulation.surpriseFactor.balanced")
})
</script>

<template>
  <AppCard padding="md">
    <template #title>
      <AppIcon :icon="Dices" size="md" />
      {{ t("settings.simulation.title") }}
    </template>

    <AppField layout="split" :label="t('settings.simulation.homeAdvantage.label')">
      <AppChip variant="accent" square>{{ homeAdvantageLabel }}</AppChip>
      <AppNumberInput v-model="settings.homeAdvantage" :min="0" :max="20" editable />
    </AppField>

    <AppField layout="split" :label="t('settings.simulation.surpriseFactor.label')">
      <AppChip variant="accent" square>{{ surpriseFactorLabel }}</AppChip>
      <AppNumberInput
        v-model="settings.surpriseFactor"
        :min="0"
        :max="100"
        :step="5"
        editable
        value-width="md"
      />
    </AppField>

    <AppField layout="split" :label="t('settings.simulation.formFactor.label')">
      <AppToggle
        v-model="settings.formFactorEnabled"
        :aria-label="t('settings.simulation.formFactor.label')"
      />
    </AppField>

    <AppField layout="split" :label="t('settings.simulation.redCardImpact.label')">
      <AppToggle
        v-model="settings.redCardImpact"
        :aria-label="t('settings.simulation.redCardImpact.label')"
      />
    </AppField>

    <AppField layout="split" :label="t('settings.simulation.injuries.label')">
      <AppToggle
        v-model="settings.injuriesEnabled"
        :aria-label="t('settings.simulation.injuries.label')"
      />
    </AppField>

    <AppField layout="split" :label="t('settings.simulation.injuryFatigueImpact.label')">
      <AppToggle
        v-model="settings.injuryFatigueImpact"
        :disabled="!settings.injuriesEnabled"
        :aria-label="t('settings.simulation.injuryFatigueImpact.label')"
      />
    </AppField>

    <AppField layout="split" :label="t('settings.simulation.fatigueFactor.label')">
      <AppToggle
        v-model="settings.fatigueFactorEnabled"
        :aria-label="t('settings.simulation.fatigueFactor.label')"
      />
    </AppField>

    <AppField layout="split" :label="t('settings.simulation.moraleFactor.label')">
      <AppToggle
        v-model="settings.moraleFactorEnabled"
        :aria-label="t('settings.simulation.moraleFactor.label')"
      />
    </AppField>

    <AppField layout="split" :label="t('settings.simulation.usePlayerPower.label')">
      <AppToggle
        v-model="settings.usePlayerPower"
        :aria-label="t('settings.simulation.usePlayerPower.label')"
      />
    </AppField>

    <AppField
      layout="split"
      :label="t('ranking.dynamicPower')"
      :hint="t('ranking.dynamicPowerHint')"
    >
      <AppToggle v-model="settings.dynamicPower" :aria-label="t('ranking.dynamicPower')" />
    </AppField>
  </AppCard>
</template>
