<script setup lang="ts">
import { ref } from "vue"
import { useI18n } from "vue-i18n"
import type { LegMode, Tiebreaker } from "@/modules/tournament/types"
import { AppModal, AppButton, AppStepper, AppButtonGroup } from "@/components/ui"
import TspLockedCard from "./TspLockedCard.vue"
import { useLegOptions } from "@/modules/tournament/composables/useLegOptions"
import {
  PromotionPlayoffField,
  ScoringFields,
  TiebreakerField,
} from "@/modules/tournament/components/config"

export interface LeagueConfigPayload {
  leagueLegMode: LegMode
  tierCount: number
  promotionCount: number
  promotionPlayoffSize: number
  tiebreaker: Tiebreaker
  winPoints: number
  drawPoints: number
  lossPoints: number
}

const props = defineProps<
  LeagueConfigPayload & {
    hasAnyResults: boolean
    isMultiTier: boolean
    maxTierCount: number
    maxPromotionCount: number
    maxPromotionPlayoffSize: number
  }
>()
const emit = defineEmits<{ save: [LeagueConfigPayload]; close: [] }>()
const { t } = useI18n()
const { leagueLegOptions } = useLegOptions()

const modalRef = ref<InstanceType<typeof AppModal>>()
const leagueLegMode = ref(props.leagueLegMode)
const tierCount = ref(props.tierCount)
const promotionCount = ref(props.promotionCount)
const promotionPlayoffSize = ref(props.promotionPlayoffSize)
const tiebreaker = ref(props.tiebreaker)
const winPoints = ref(props.winPoints)
const drawPoints = ref(props.drawPoints)
const lossPoints = ref(props.lossPoints)

function handleSave() {
  emit("save", {
    leagueLegMode: leagueLegMode.value,
    tierCount: tierCount.value,
    promotionCount: promotionCount.value,
    promotionPlayoffSize: promotionPlayoffSize.value,
    tiebreaker: tiebreaker.value,
    winPoints: winPoints.value,
    drawPoints: drawPoints.value,
    lossPoints: lossPoints.value,
  })
  modalRef.value?.close()
}
</script>

<template>
  <AppModal
    ref="modalRef"
    :title="t('tournament.create.config.league')"
    width="420px"
    @close="emit('close')"
  >
    <div class="form-stack">
      <TspLockedCard
        :title="t('tournament.settingsPage.leagueFormat.title')"
        :locked="hasAnyResults"
        :locked-message="t('tournament.settingsPage.leagueFormat.lockedBanner')"
      >
        <div class="form-row">
          <span class="form-label">{{ t("tournament.create.roundFormat") }}</span>
          <AppButtonGroup v-model="leagueLegMode" :options="leagueLegOptions" />
        </div>
      </TspLockedCard>

      <template v-if="isMultiTier">
        <TspLockedCard
          :title="t('tournament.settingsPage.leagueFormat.divisions.title')"
          :locked="hasAnyResults"
          :locked-message="t('tournament.settingsPage.leagueFormat.divisions.lockedBanner')"
        >
          <AppStepper
            v-model="tierCount"
            :label="t('tournament.settingsPage.leagueFormat.numberOfDivisions')"
            :min="2"
            :max="maxTierCount"
            :hint="t('tournament.settingsPage.leagueFormat.minTeams')"
          />
          <AppStepper
            v-model="promotionCount"
            :label="t('tournament.create.promotionRelegation')"
            :min="0"
            :max="maxPromotionCount"
            :hint="t('tournament.settingsPage.leagueFormat.slotsSwapped')"
          />
          <PromotionPlayoffField v-model="promotionPlayoffSize" :max="maxPromotionPlayoffSize" />
        </TspLockedCard>
      </template>

      <TiebreakerField v-model="tiebreaker" />

      <ScoringFields
        v-model:win-points="winPoints"
        v-model:draw-points="drawPoints"
        v-model:loss-points="lossPoints"
        :locked="hasAnyResults"
      />
    </div>

    <template #footer>
      <AppButton variant="filled" block @click="handleSave">{{ t("common.save") }}</AppButton>
    </template>
  </AppModal>
</template>

<style src="./settings.css"></style>
