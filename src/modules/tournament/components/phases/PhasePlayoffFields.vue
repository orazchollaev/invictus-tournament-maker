<script setup lang="ts">
import { computed, watch } from "vue"
import { useI18n } from "vue-i18n"
import { AppButtonGroup, AppCard, AppStepper } from "@/components/ui"
import { useLegOptions } from "@/modules/tournament/composables/useLegOptions"
import type { PhasePlayoffConfig } from "@/modules/tournament/types"
import { phaseLimits } from "@/modules/tournament/utils/phaseConfigDraft"

const props = defineProps<{
  teamCount: number
  /** The teams that really reach the phase, which may still be too few to play it. */
  intake: number
}>()
const config = defineModel<PhasePlayoffConfig>("config", { required: true })

const { t } = useI18n()
const { legOptions } = useLegOptions()

const maxPlayoffRounds = computed(() => phaseLimits.playoffRounds(props.teamCount))
watch(maxPlayoffRounds, (max) => {
  config.value.roundCount = Math.min(config.value.roundCount, max)
})
const playoffDivisor = computed(() => 2 ** config.value.roundCount)
const playoffFits = computed(() => props.intake % playoffDivisor.value === 0)
const playoffWinners = computed(() => Math.floor(props.intake / playoffDivisor.value))

const seedModeOptions = computed(() => [
  { value: "seeded" as const, label: t("common.seeded") },
  { value: "random" as const, label: t("common.random") },
])
</script>

<template>
  <AppCard variant="outlined" padding="md" :title="t('tournament.phases.config.shape')">
    <div class="form-rows">
      <AppStepper
        v-model="config.roundCount"
        :label="t('tournament.phases.config.rounds')"
        :hint="t('tournament.phases.config.roundsHint')"
        :min="1"
        :max="maxPlayoffRounds"
      />
      <div class="form-row">
        <span class="form-label form-label--md">
          {{ t("tournament.phases.config.seedMode") }}
        </span>
        <AppButtonGroup v-model="config.seedMode" :options="seedModeOptions" />
      </div>
      <div class="form-row">
        <span class="form-label form-label--md">
          {{ t("tournament.phases.config.legs") }}
        </span>
        <AppButtonGroup v-model="config.legMode" :options="legOptions" />
      </div>
    </div>
    <p class="phase-config-note">
      {{
        playoffFits
          ? t("tournament.phases.config.playoffAdvancing", {
              count: playoffWinners,
              losers: intake - playoffWinners,
            })
          : t("tournament.phases.errors.playoffSize", {
              intake: intake,
              divisor: playoffDivisor,
            })
      }}
    </p>
    <p class="phase-config-note">
      {{
        t(
          config.seedMode === "seeded"
            ? "tournament.phases.config.playoffSeeded"
            : "tournament.phases.config.playoffRandom"
        )
      }}
    </p>
  </AppCard>
</template>

<style scoped src="./phases.css"></style>
