<script setup lang="ts">
/**
 * Knockout config, used by both the create page and the settings page, for a
 * bracket and for the play-off at the end of a league. With a `tournamentId` the
 * tournament already exists: the draw card offers a redraw instead of explaining
 * the methods, and what results have settled is locked.
 */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { AppButton, AppButtonGroup, AppModal, AppStepper, AppToggleRow } from "@/components/ui"
import { DOUBLE_ELIM_MIN_TEAMS } from "@/engine"
import {
  knockoutStagesForRoundCount,
  totalRoundsForSize,
} from "@/modules/tournament/utils/knockoutStages"
import { useRedraw } from "@/modules/tournament/composables/useRedraw"
import AwayGoalsOption from "./AwayGoalsOption.vue"
import KnockoutLegsCard from "./KnockoutLegsCard.vue"
import LockedCard from "./LockedCard.vue"
import RedrawRoundsOption from "./RedrawRoundsOption.vue"
import type { KnockoutConfigPayload } from "./types"

const props = withDefaults(
  defineProps<
    KnockoutConfigPayload & {
      /** `leaguePlayoff` asks how many places qualify; `bracket` how the field is drawn. */
      variant: "bracket" | "leaguePlayoff"
      /** The bracket follows a group stage, so what is set is how groups are paired. */
      isGroupFormat?: boolean
      /** Teams in the tournament: what the format options and qualifier places allow. */
      teamCount: number
      /** Teams expected in a bracket not built yet, to know which rounds it will have. */
      bracketTeamCount?: number
      /** Set only once the tournament exists. */
      tournamentId?: string
      /** Rounds of the bracket as it stands; 0 while there is none. */
      roundCount?: number
      hasAnyResults?: boolean
      groupsDone?: boolean
      playoffStarted?: boolean
    }
  >(),
  { bracketTeamCount: 0, tournamentId: undefined, roundCount: 0 }
)

const emit = defineEmits<{ save: [KnockoutConfigPayload]; close: []; openManualDraw: [] }>()

const { t } = useI18n()
const redraw = useRedraw()

const modalRef = ref<InstanceType<typeof AppModal>>()
const drawType = ref(props.drawType)
const doubleElim = ref(props.doubleElim)
const hasThirdPlace = ref(props.hasThirdPlace && !props.doubleElim)
const roundLegModes = ref({ ...props.roundLegModes })
const finalLegMode = ref(props.finalLegMode)
const thirdPlaceLegMode = ref(props.thirdPlaceLegMode)
const awayGoals = ref(props.awayGoals)
const redrawRounds = ref(props.redrawRounds)
const playoffQualifierCount = ref(props.playoffQualifierCount)
const leaguePlayoffSeedMode = ref(props.leaguePlayoffSeedMode)
const groupPlayoffSeedMode = ref(props.groupPlayoffSeedMode)

const isPlayoff = computed(() => props.variant === "leaguePlayoff")
const locked = computed(() => (isPlayoff.value ? props.playoffStarted : props.hasAnyResults))

const visibleStages = computed(() => {
  // A bracket that exists says how many rounds it has. A play-off that has not
  // started, or a tournament still being made, is estimated from its size.
  const estimate = isPlayoff.value ? playoffQualifierCount.value : props.bracketTeamCount
  const rounds =
    props.roundCount || (props.tournamentId && !isPlayoff.value ? 0 : totalRoundsForSize(estimate))
  return knockoutStagesForRoundCount(rounds)
})

/** Only while the tournament is being made: the bracket is built one way or the other. */
const canDoubleElim = computed(() => {
  if (props.tournamentId) return false
  const field = isPlayoff.value ? playoffQualifierCount.value : props.teamCount
  return field >= DOUBLE_ELIM_MIN_TEAMS
})
const canThirdPlace = computed(() => {
  if (isPlayoff.value || doubleElim.value) return false
  return props.tournamentId ? props.roundCount >= 2 : props.teamCount >= 4
})

const seeded = { value: "seeded" as const, label: t("common.seeded") }
const random = { value: "random" as const, label: t("common.random") }
const manual = { value: "manual" as const, label: t("common.manual") }
const drawOptions = [random, seeded, manual]
const leaguePlayoffSeedOptions = [seeded, random, manual]
const groupPlayoffSeedOptions = [
  { value: "cross" as const, label: t("tournament.create.cross") },
  { value: "no-same-group" as const, label: t("tournament.create.noRematch") },
  random,
  manual,
]

function handleRedraw() {
  if (drawType.value === "manual") emit("openManualDraw")
  else if (props.tournamentId) void redraw(props.tournamentId, drawType.value)
}

function handleSave() {
  emit("save", {
    drawType: drawType.value,
    doubleElim: doubleElim.value,
    hasThirdPlace: hasThirdPlace.value && !doubleElim.value,
    roundLegModes: roundLegModes.value,
    finalLegMode: finalLegMode.value,
    thirdPlaceLegMode: thirdPlaceLegMode.value,
    awayGoals: awayGoals.value,
    redrawRounds: redrawRounds.value && !doubleElim.value,
    playoffQualifierCount: playoffQualifierCount.value,
    leaguePlayoffSeedMode: leaguePlayoffSeedMode.value,
    groupPlayoffSeedMode: groupPlayoffSeedMode.value,
  })
  modalRef.value?.close()
}
</script>

<template>
  <AppModal
    ref="modalRef"
    :title="t('tournament.create.config.knockout')"
    width="420px"
    @close="emit('close')"
  >
    <div class="form-stack">
      <template v-if="isPlayoff">
        <LockedCard
          :locked="playoffStarted"
          :locked-message="t('tournament.settingsPage.leagueFormat.playoff.lockedBanner')"
        >
          <AppStepper
            v-model="playoffQualifierCount"
            :label="t('tournament.create.playoff.qualifierCount')"
            :min="2"
            :max="Math.max(2, teamCount)"
            :hint="t('tournament.create.playoff.qualifierCountHint')"
          />
        </LockedCard>

        <LockedCard
          :title="t('tournament.create.playoff.seedMode')"
          :locked="playoffStarted"
          :locked-message="t('tournament.settingsPage.leagueFormat.playoff.lockedBanner')"
        >
          <AppButtonGroup v-model="leaguePlayoffSeedMode" :options="leaguePlayoffSeedOptions" />
        </LockedCard>
      </template>

      <LockedCard
        v-else-if="isGroupFormat"
        :title="t('tournament.settingsPage.playoffSeeding.title')"
        :locked="groupsDone"
        :locked-message="t('tournament.settingsPage.playoffSeeding.lockedBanner')"
      >
        <AppButtonGroup v-model="groupPlayoffSeedMode" :options="groupPlayoffSeedOptions" />
        <div v-if="!tournamentId" class="hint-box hint-box--bottom">
          {{
            t("tournament.create.playoffHint", {
              cross: t("tournament.create.cross"),
              noRematch: t("tournament.create.noRematch"),
              random: t("common.random"),
            })
          }}
        </div>
      </LockedCard>

      <LockedCard
        v-else
        :title="t('tournament.create.drawMethod')"
        :locked="hasAnyResults"
        :locked-message="t('tournament.settingsPage.drawMethod.lockedBanner')"
      >
        <div v-if="tournamentId" class="form-row">
          <AppButtonGroup v-model="drawType" :options="drawOptions" />
          <AppButton @click="handleRedraw">
            {{ t("tournament.settingsPage.drawMethod.regenerate") }}
          </AppButton>
        </div>
        <template v-else>
          <AppButtonGroup v-model="drawType" :options="drawOptions" />
          <div class="hint-box hint-box--bottom">
            {{
              t("tournament.create.drawHint", {
                random: t("common.random"),
                seeded: t("common.seeded"),
                manual: t("common.manual"),
              })
            }}
          </div>
        </template>
      </LockedCard>

      <LockedCard
        v-if="canDoubleElim || canThirdPlace"
        :title="t('tournament.create.options')"
        :locked="locked"
        :locked-message="t('tournament.settingsPage.formatOptions.lockedBanner')"
      >
        <AppToggleRow
          v-if="canDoubleElim"
          v-model="doubleElim"
          :label="t('tournament.create.doubleElim')"
          :hint="t('tournament.create.doubleElimHint')"
        />
        <AppToggleRow
          v-if="canThirdPlace"
          v-model="hasThirdPlace"
          :label="t('tournament.create.thirdPlace')"
          :hint="t('tournament.create.thirdPlaceHint')"
        />
      </LockedCard>

      <KnockoutLegsCard
        v-model:round-leg-modes="roundLegModes"
        v-model:final-leg-mode="finalLegMode"
        v-model:third-place-leg-mode="thirdPlaceLegMode"
        :stages="visibleStages"
        :show-third-place="hasThirdPlace && !doubleElim && !isPlayoff"
        :locked="locked"
      />

      <AwayGoalsOption v-model="awayGoals" />
      <RedrawRoundsOption v-if="!doubleElim" v-model="redrawRounds" />
    </div>

    <template #footer>
      <AppButton variant="filled" block @click="handleSave">{{ t("common.save") }}</AppButton>
    </template>
  </AppModal>
</template>
