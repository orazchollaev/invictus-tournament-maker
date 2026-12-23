<script setup lang="ts">
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppButtonGroup, AppCard, AppToggle } from "@/components/ui"
import { useLegOptions } from "@/modules/tournament/composables/useLegOptions"
import type { KnockoutStage } from "@/modules/tournament/types"
import {
  knockoutStagesForRoundCount,
  totalRoundsForSize,
} from "@/modules/tournament/utils/knockoutStages"
import type { KnockoutDraft } from "@/modules/tournament/utils/phaseConfigDraft"

const props = defineProps<{ teamCount: number }>()
const config = defineModel<KnockoutDraft>("config", { required: true })

const STAGE_LABEL_KEYS: Record<KnockoutStage, string> = {
  r64: "tournament.settingsPage.legsPerMatch.r64",
  r32: "tournament.settingsPage.legsPerMatch.r32",
  r16: "tournament.settingsPage.legsPerMatch.r16",
  quarterfinal: "tournament.settingsPage.legsPerMatch.quarterFinal",
  semifinal: "tournament.settingsPage.legsPerMatch.semiFinal",
}

const { t } = useI18n()
const { multiLegOptions } = useLegOptions()

/** Round rows shown for a knockout phase, same rule the create-time modal
 *  uses: derived from how many teams actually reach the bracket. */
const visibleKnockoutStages = computed(() =>
  knockoutStagesForRoundCount(totalRoundsForSize(props.teamCount))
)

const seedModeOptions = computed(() => [
  { value: "seeded" as const, label: t("common.seeded") },
  { value: "random" as const, label: t("common.random") },
])
</script>

<template>
  <AppCard variant="outlined" padding="md" :title="t('tournament.phases.config.shape')">
    <div class="form-rows">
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
        <AppButtonGroup v-model="config.knockoutLegMode" :options="multiLegOptions" />
      </div>
      <div class="form-option">
        <span class="form-option-label">
          {{ t("tournament.create.doubleElim") }}
        </span>
        <AppToggle v-model="config.doubleElim" :aria-label="t('tournament.create.doubleElim')" />
      </div>
      <div v-if="!config.doubleElim" class="form-option">
        <span class="form-option-label">
          {{ t("tournament.phases.config.thirdPlace") }}
        </span>
        <AppToggle
          v-model="config.hasThirdPlace"
          :aria-label="t('tournament.phases.config.thirdPlace')"
        />
      </div>
      <div class="form-option">
        <span class="form-option-label">
          {{ t("tournament.venue.neutralFinal") }}
        </span>
        <AppToggle v-model="config.neutralFinal" :aria-label="t('tournament.venue.neutralFinal')" />
      </div>
      <div v-if="!config.doubleElim" class="form-option">
        <div class="form-option-text">
          <span class="form-option-label">{{ t("redraw.label") }}</span>
          <span class="form-option-hint">{{ t("redraw.hint") }}</span>
        </div>
        <AppToggle v-model="config.redrawRounds" :aria-label="t('redraw.label')" />
      </div>
    </div>
  </AppCard>

  <AppCard variant="outlined" padding="md" :title="t('tournament.settingsPage.legsPerMatch.title')">
    <div class="form-rows">
      <div v-for="stage in visibleKnockoutStages" :key="stage" class="form-row">
        <span class="form-label">{{ t(STAGE_LABEL_KEYS[stage]) }}</span>
        <AppButtonGroup v-model="config.roundLegModes[stage]" :options="multiLegOptions" />
      </div>
      <div class="form-row">
        <span class="form-label">{{ t("tournament.settingsPage.legsPerMatch.final") }}</span>
        <AppButtonGroup v-model="config.finalLegMode" :options="multiLegOptions" />
      </div>
      <div v-if="config.hasThirdPlace && !config.doubleElim" class="form-row">
        <span class="form-label">
          {{ t("tournament.settingsPage.legsPerMatch.thirdPlace") }}
        </span>
        <AppButtonGroup v-model="config.thirdPlaceLegMode" :options="multiLegOptions" />
      </div>
    </div>
  </AppCard>
</template>

<style scoped src="./phases.css"></style>
