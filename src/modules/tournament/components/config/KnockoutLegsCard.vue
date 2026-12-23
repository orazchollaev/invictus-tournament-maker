<script setup lang="ts">
/** One or two legs, round by round, for the rounds this knockout will have. */
import { useI18n } from "vue-i18n"
import { AppButtonGroup } from "@/components/ui"
import { useLegOptions } from "@/modules/tournament/composables/useLegOptions"
import type { KnockoutStage, LegMode } from "@/modules/tournament/types"
import LockedCard from "./LockedCard.vue"

defineProps<{ stages: KnockoutStage[]; showThirdPlace?: boolean; locked?: boolean }>()

const roundLegModes = defineModel<Record<KnockoutStage, LegMode>>("roundLegModes", {
  required: true,
})
const finalLegMode = defineModel<LegMode>("finalLegMode", { required: true })
const thirdPlaceLegMode = defineModel<LegMode>("thirdPlaceLegMode", { required: true })

const STAGE_LABEL_KEYS: Record<KnockoutStage, string> = {
  r64: "tournament.settingsPage.legsPerMatch.r64",
  r32: "tournament.settingsPage.legsPerMatch.r32",
  r16: "tournament.settingsPage.legsPerMatch.r16",
  quarterfinal: "tournament.settingsPage.legsPerMatch.quarterFinal",
  semifinal: "tournament.settingsPage.legsPerMatch.semiFinal",
}

const { t } = useI18n()
const { legOptions } = useLegOptions()

function setStage(stage: KnockoutStage, mode: LegMode) {
  roundLegModes.value = { ...roundLegModes.value, [stage]: mode }
}
</script>

<template>
  <LockedCard
    :title="t('tournament.settingsPage.legsPerMatch.title')"
    :locked="locked"
    :locked-message="t('tournament.settingsPage.legsPerMatch.lockedBanner')"
  >
    <div class="form-rows">
      <div v-for="stage in stages" :key="stage" class="form-row">
        <span class="form-label">{{ t(STAGE_LABEL_KEYS[stage]) }}</span>
        <AppButtonGroup
          :model-value="roundLegModes[stage]"
          :options="legOptions"
          @update:model-value="(mode) => setStage(stage, mode as LegMode)"
        />
      </div>
      <div class="form-row">
        <span class="form-label">{{ t("tournament.settingsPage.legsPerMatch.final") }}</span>
        <AppButtonGroup v-model="finalLegMode" :options="legOptions" />
      </div>
      <div v-if="showThirdPlace" class="form-row">
        <span class="form-label">{{ t("tournament.settingsPage.legsPerMatch.thirdPlace") }}</span>
        <AppButtonGroup v-model="thirdPlaceLegMode" :options="legOptions" />
      </div>
    </div>
  </LockedCard>
</template>
