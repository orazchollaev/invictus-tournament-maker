<script setup lang="ts">
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppButtonGroup, AppCard, AppStepper, AppToggle } from "@/components/ui"
import { legModeToCount } from "@/engine"
import { ScoringFields, TiebreakerField } from "@/modules/tournament/components/config"
import { useLegOptions } from "@/modules/tournament/composables/useLegOptions"
import type { PhaseSwissConfig } from "@/modules/tournament/types"
import { phaseLimits } from "@/modules/tournament/utils/phaseConfigDraft"

const props = defineProps<{ teamCount: number }>()
const config = defineModel<PhaseSwissConfig>("config", { required: true })

const { t } = useI18n()
const { multiLegOptions } = useLegOptions()

const maxOpponents = computed(() => phaseLimits.opponents(props.teamCount))
const maxPots = computed(() => phaseLimits.pots(props.teamCount))

/** How many matchdays the Swiss draw will produce, so the size is visible up front. */
const swissMatchdays = computed(
  () => config.value.opponentCount * legModeToCount(config.value.legMode)
)
</script>

<template>
  <AppCard variant="outlined" padding="md" :title="t('tournament.phases.config.shape')">
    <div class="form-rows">
      <AppStepper
        v-model="config.opponentCount"
        :label="t('tournament.phases.config.opponents')"
        :min="1"
        :max="maxOpponents"
      />
      <AppStepper
        v-model="config.potCount"
        :label="t('tournament.phases.config.pots')"
        :min="1"
        :max="maxPots"
      />
      <div class="form-row">
        <span class="form-label form-label--md">
          {{ t("tournament.phases.config.legs") }}
        </span>
        <AppButtonGroup v-model="config.legMode" :options="multiLegOptions" />
      </div>
      <div class="form-option">
        <span class="form-option-label">
          {{ t("tournament.phases.config.balance") }}
        </span>
        <AppToggle
          v-model="config.balanceHomeAway"
          :aria-label="t('tournament.phases.config.balance')"
        />
      </div>
    </div>
    <p class="phase-config-note">
      {{ t("tournament.phases.config.swissSize", { matchdays: swissMatchdays }) }}
    </p>
  </AppCard>

  <TiebreakerField v-model="config.tiebreaker" />
  <ScoringFields
    v-model:win-points="config.winPoints"
    v-model:draw-points="config.drawPoints"
    v-model:loss-points="config.lossPoints"
  />
</template>

<style scoped src="./phases.css"></style>
