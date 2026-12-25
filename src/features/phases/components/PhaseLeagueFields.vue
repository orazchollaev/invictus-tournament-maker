<script setup lang="ts">
import { computed, watch } from "vue"
import { useI18n } from "vue-i18n"
import { AppButtonGroup, AppCard, AppStepper } from "@/shared/ui"
import ScoringFields from "@/features/format/components/ScoringFields.vue"
import TiebreakerField from "@/features/format/components/TiebreakerField.vue"
import { useLegOptions } from "@/features/format/composables/useLegOptions"
import type { PhaseLeagueConfig } from "@/domain/types/tournament"
import { phaseLimits } from "../utils/phaseConfigDraft"

const props = defineProps<{ teamCount: number }>()
const config = defineModel<Required<PhaseLeagueConfig>>("config", { required: true })

const { t } = useI18n()
const { leagueLegOptions } = useLegOptions()

const maxRelegation = computed(() => phaseLimits.relegation(props.teamCount))
watch(maxRelegation, (max) => {
  config.value.relegationCount = Math.min(config.value.relegationCount, max)
})
</script>

<template>
  <AppCard variant="outlined" padding="md" :title="t('tournament.phases.config.shape')">
    <div class="form-rows">
      <div class="form-row">
        <span class="form-label form-label--md">
          {{ t("tournament.phases.config.legs") }}
        </span>
        <AppButtonGroup v-model="config.legMode" :options="leagueLegOptions" />
      </div>
      <AppStepper
        v-model="config.relegationCount"
        :label="t('tournament.phases.config.relegation')"
        :min="0"
        :max="maxRelegation"
        :hint="t('tournament.phases.config.relegationHint')"
      />
    </div>
  </AppCard>

  <TiebreakerField v-model="config.tiebreaker" />
  <ScoringFields
    v-model:win-points="config.winPoints"
    v-model:draw-points="config.drawPoints"
    v-model:loss-points="config.lossPoints"
  />
</template>

<style scoped src="./phases.css"></style>
