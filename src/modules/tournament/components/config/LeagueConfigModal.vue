<script setup lang="ts">
/**
 * League config, used by both the create page and the settings page. While the
 * tournament is being made (`fieldTeams` given) the teams can be placed into
 * divisions by hand; once it exists its divisions are drawn up again from the
 * field, and results lock the shape.
 */
import { computed, ref, watch } from "vue"
import { useI18n } from "vue-i18n"
import { AppButton, AppButtonGroup, AppModal, AppStepper } from "@/components/ui"
import { MAX_TIER_COUNT } from "@/domain/core/limits"
import { maxPromotionCountFor } from "@/domain"
import type { Team } from "@/domain/types/team"
import { useLegOptions } from "@/modules/tournament/composables/useLegOptions"
import { assignTiersByPower, groupByTier } from "@/modules/tournament/utils/tierAssignment"
import LockedCard from "./LockedCard.vue"
import PromotionPlayoffField from "./PromotionPlayoffField.vue"
import ScoringFields from "./ScoringFields.vue"
import TiebreakerField from "./TiebreakerField.vue"
import TierAssignment from "./TierAssignment.vue"
import type { LeagueConfigPayload } from "./types"

const props = withDefaults(
  defineProps<
    LeagueConfigPayload & {
      teamCount: number
      /** The teams picked so far; only while the tournament is being made. */
      fieldTeams?: Team[]
      hasAnyResults?: boolean
    }
  >(),
  { fieldTeams: undefined }
)

const emit = defineEmits<{ save: [LeagueConfigPayload]; close: [] }>()

const { t } = useI18n()
const { leagueLegOptions } = useLegOptions()

const modalRef = ref<InstanceType<typeof AppModal>>()
const leagueLegMode = ref(props.leagueLegMode)
const tierCount = ref(props.tierCount)
const tierAssignments = ref({ ...props.tierAssignments })
const promotionCount = ref(props.promotionCount)
const promotionPlayoffSize = ref(props.promotionPlayoffSize)
const tiebreaker = ref(props.tiebreaker)
const winPoints = ref(props.winPoints)
const drawPoints = ref(props.drawPoints)
const lossPoints = ref(props.lossPoints)

const isNew = computed(() => !!props.fieldTeams)
/** An existing league keeps the shape it was made with: one table, or divisions. */
const showDivisions = computed(() => isNew.value || props.tierCount > 1)
const maxTierCount = computed(() => Math.min(MAX_TIER_COUNT, Math.floor(props.teamCount / 2)))

const tiers = computed(() =>
  groupByTier(props.fieldTeams ?? [], tierAssignments.value, tierCount.value)
)
const tierSizes = computed(() =>
  isNew.value
    ? tiers.value.map((teams) => teams.length)
    : Array.from({ length: tierCount.value }, () => Math.floor(props.teamCount / tierCount.value))
)

const maxPromotionCount = computed(() =>
  maxPromotionCountFor(tierSizes.value, promotionPlayoffSize.value)
)
/** The play-off sits below direct promotion and above the division's own drop zone. */
const maxPlayoffSize = computed(() =>
  tierCount.value > 1 ? Math.max(0, Math.min(...tierSizes.value) - 2 * promotionCount.value - 1) : 0
)

watch(maxPromotionCount, (max) => {
  if (promotionCount.value > max) promotionCount.value = max
})
watch(tierCount, (count) => {
  if (props.fieldTeams) tierAssignments.value = assignTiersByPower(props.fieldTeams, count)
})

function handleSave() {
  emit("save", {
    leagueLegMode: leagueLegMode.value,
    tierCount: tierCount.value,
    tierAssignments: tierAssignments.value,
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
      <LockedCard
        :title="t('tournament.create.roundFormat')"
        :locked="hasAnyResults"
        :locked-message="t('tournament.settingsPage.leagueFormat.lockedBanner')"
      >
        <div class="form-row">
          <span class="form-label">{{ t("tournament.create.schedule") }}</span>
          <AppButtonGroup v-model="leagueLegMode" :options="leagueLegOptions" />
        </div>
      </LockedCard>

      <LockedCard
        v-if="showDivisions"
        :title="t('tournament.create.tiers')"
        :locked="hasAnyResults"
        :locked-message="t('tournament.settingsPage.leagueFormat.divisions.lockedBanner')"
      >
        <AppStepper
          v-model="tierCount"
          :label="t('tournament.create.numberOfTiers')"
          :min="isNew ? 1 : 2"
          :max="maxTierCount"
          :hint="
            tierCount === 1
              ? t('tournament.create.singleDivision')
              : t('tournament.create.divisions', { n: tierCount })
          "
        />

        <template v-if="tierCount > 1">
          <AppStepper
            v-model="promotionCount"
            :label="t('tournament.create.promotionRelegation')"
            :min="0"
            :max="maxPromotionCount"
            :hint="t('tournament.create.teamsSwap')"
          />
          <PromotionPlayoffField v-model="promotionPlayoffSize" :max="maxPlayoffSize" />
          <TierAssignment
            v-if="isNew"
            :tiers="tiers"
            @move="(teamId, tier) => (tierAssignments[teamId] = tier)"
          />
        </template>
      </LockedCard>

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
