<script setup lang="ts">
/**
 * A phase's direct entrants: how many teams join it without qualifying, and
 * where they sit in its draw. Only the number is fixed here — it sizes every
 * phase downstream — while the teams themselves are picked when the phase
 * starts.
 */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppButtonGroup, AppStepper } from "@/components/ui"
import type { EntrantPlacement } from "@/modules/tournament/types"

/** Plenty for any real format; the stepper needs a ceiling. */
const MAX_ENTRANTS = 64

const count = defineModel<number>("count", { required: true })
const placement = defineModel<EntrantPlacement>("placement", { required: true })

const { t } = useI18n()

const placementOptions = computed(() => [
  { value: "top" as const, label: t("tournament.phases.entrants.placements.top") },
  { value: "power" as const, label: t("tournament.phases.entrants.placements.power") },
  { value: "bottom" as const, label: t("tournament.phases.entrants.placements.bottom") },
])
</script>

<template>
  <div class="form-card">
    <div class="form-section-title">{{ t("tournament.phases.entrants.title") }}</div>
    <div class="form-rows">
      <AppStepper
        v-model="count"
        :label="t('tournament.phases.entrants.count')"
        :hint="t('tournament.phases.entrants.countHint')"
        :min="0"
        :max="MAX_ENTRANTS"
      />
      <div v-if="count > 0" class="form-row">
        <span class="form-label form-label--md">
          {{ t("tournament.phases.entrants.placement") }}
        </span>
        <AppButtonGroup v-model="placement" :options="placementOptions" />
      </div>
    </div>
    <p v-if="count > 0" class="phase-config-note">
      {{ t(`tournament.phases.entrants.placementHint.${placement}`) }}
    </p>
  </div>
</template>

<style scoped src="./phases.css"></style>
