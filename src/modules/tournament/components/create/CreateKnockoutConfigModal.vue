<script setup lang="ts">
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import {
  AppModal,
  AppButton,
  AppCard,
  AppStepper,
  AppButtonGroup,
  AppToggle,
} from "@/components/ui"
import type {
  KnockoutStage,
  LegMode,
  LeaguePlayoffSeedMode,
  PlayoffSeedMode,
} from "@/modules/tournament/types"
import { DOUBLE_ELIM_MIN_TEAMS } from "@/engine"
import { useLegOptions } from "@/modules/tournament/composables/useLegOptions"
import { AwayGoalsOption, RedrawRoundsOption } from "@/modules/tournament/components/config"
import {
  knockoutStagesForRoundCount,
  totalRoundsForSize,
} from "@/modules/tournament/composables/useKnockoutRoundStages"

type DrawType = "random" | "seeded" | "manual"

const props = defineProps<
  KnockoutConfigPayload & {
    /** bracket/group formats show draw+thirdPlace+legs; leaguePlayoff shows qualifier count+seeding. */
    variant: "bracket" | "leaguePlayoff"
    /** group+knockout: this modal controls the bracket pairing after groups
     *  finish (cross/no-same-group/random/manual) — group formation itself
     *  is configured in the Group config modal instead. */
    isGroupFormat?: boolean
    selectedCount: number
    maxPlayoffQualifiers: number
    /** estimated number of teams/qualifiers that will enter the knockout
     *  bracket — used only to decide which round rows to show. */
    bracketTeamCount: number
  }
>()

const emit = defineEmits<{ save: [KnockoutConfigPayload]; close: [] }>()

const STAGE_LABEL_KEYS: Record<KnockoutStage, string> = {
  r64: "tournament.settingsPage.legsPerMatch.r64",
  r32: "tournament.settingsPage.legsPerMatch.r32",
  r16: "tournament.settingsPage.legsPerMatch.r16",
  quarterfinal: "tournament.settingsPage.legsPerMatch.quarterFinal",
  semifinal: "tournament.settingsPage.legsPerMatch.semiFinal",
}

export interface KnockoutConfigPayload {
  drawType: DrawType
  doubleElim: boolean
  hasThirdPlace: boolean
  roundLegModes: Record<KnockoutStage, LegMode>
  finalLegMode: LegMode
  thirdPlaceLegMode: LegMode
  awayGoals: boolean
  redrawRounds: boolean
  playoffQualifierCount: number
  leaguePlayoffSeedMode: LeaguePlayoffSeedMode
  groupPlayoffSeedMode: PlayoffSeedMode
}

const { t } = useI18n()
const { legOptions } = useLegOptions()

const modalRef = ref<InstanceType<typeof AppModal>>()
const drawType = ref(props.drawType)
const hasThirdPlace = ref(props.hasThirdPlace && !props.doubleElim)
const doubleElim = ref(props.doubleElim)
const roundLegModes = ref<Record<KnockoutStage, LegMode>>({ ...props.roundLegModes })
const finalLegMode = ref(props.finalLegMode)
const thirdPlaceLegMode = ref(props.thirdPlaceLegMode)
const awayGoals = ref(props.awayGoals)
const redrawRounds = ref(props.redrawRounds)
const playoffQualifierCount = ref(props.playoffQualifierCount)
const leaguePlayoffSeedMode = ref(props.leaguePlayoffSeedMode)
const groupPlayoffSeedMode = ref(props.groupPlayoffSeedMode)

const visibleStages = computed(() => {
  const count =
    props.variant === "leaguePlayoff" ? playoffQualifierCount.value : props.bracketTeamCount
  return knockoutStagesForRoundCount(totalRoundsForSize(count))
})

const drawOptions = computed(() => [
  { value: "random", label: t("common.random") },
  { value: "seeded", label: t("common.seeded") },
  { value: "manual", label: t("common.manual") },
])

const leaguePlayoffSeedOptions = computed(() => [
  { value: "seeded" as const, label: t("common.seeded") },
  { value: "random" as const, label: t("common.random") },
  { value: "manual" as const, label: t("common.manual") },
])

const groupPlayoffSeedOptions = computed(() => [
  { value: "cross" as const, label: t("tournament.create.cross") },
  { value: "no-same-group" as const, label: t("tournament.create.noRematch") },
  { value: "random" as const, label: t("common.random") },
  { value: "manual" as const, label: t("common.manual") },
])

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
      <template v-if="props.variant === 'bracket'">
        <AppCard
          v-if="!props.isGroupFormat"
          variant="outlined"
          padding="md"
          :title="t('tournament.create.drawMethod')"
        >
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
        </AppCard>

        <AppCard
          v-else
          variant="outlined"
          padding="md"
          :title="t('tournament.settingsPage.playoffSeeding.title')"
        >
          <AppButtonGroup v-model="groupPlayoffSeedMode" :options="groupPlayoffSeedOptions" />
          <div class="hint-box hint-box--bottom">
            {{
              t("tournament.create.playoffHint", {
                cross: t("tournament.create.cross"),
                noRematch: t("tournament.create.noRematch"),
                random: t("common.random"),
              })
            }}
          </div>
        </AppCard>

        <AppCard
          v-if="
            props.selectedCount >= DOUBLE_ELIM_MIN_TEAMS ||
            (props.selectedCount >= 4 && !doubleElim)
          "
          variant="outlined"
          padding="md"
          :title="t('tournament.create.options')"
        >
          <div
            v-if="props.selectedCount >= DOUBLE_ELIM_MIN_TEAMS"
            class="form-option form-option--clickable"
            @click="doubleElim = !doubleElim"
          >
            <div class="form-option-text">
              <span class="form-option-label">{{ t("tournament.create.doubleElim") }}</span>
              <span class="form-option-hint">{{ t("tournament.create.doubleElimHint") }}</span>
            </div>
            <AppToggle
              v-model="doubleElim"
              :aria-label="t('tournament.create.doubleElim')"
              @click.stop
            />
          </div>
          <div
            v-if="!doubleElim"
            class="form-option form-option--clickable"
            @click="hasThirdPlace = !hasThirdPlace"
          >
            <div class="form-option-text">
              <span class="form-option-label">{{ t("tournament.create.thirdPlace") }}</span>
              <span class="form-option-hint">{{ t("tournament.create.thirdPlaceHint") }}</span>
            </div>
            <AppToggle
              v-model="hasThirdPlace"
              :aria-label="t('tournament.create.thirdPlace')"
              @click.stop
            />
          </div>
        </AppCard>

        <AppCard
          variant="outlined"
          padding="md"
          :title="t('tournament.settingsPage.legsPerMatch.title')"
        >
          <div class="form-rows">
            <div v-for="stage in visibleStages" :key="stage" class="form-row">
              <span class="form-label">{{ t(STAGE_LABEL_KEYS[stage]) }}</span>
              <AppButtonGroup v-model="roundLegModes[stage]" :options="legOptions" />
            </div>
            <div class="form-row">
              <span class="form-label">{{ t("tournament.settingsPage.legsPerMatch.final") }}</span>
              <AppButtonGroup v-model="finalLegMode" :options="legOptions" />
            </div>
            <div v-if="hasThirdPlace" class="form-row">
              <span class="form-label">
                {{ t("tournament.settingsPage.legsPerMatch.thirdPlace") }}
              </span>
              <AppButtonGroup v-model="thirdPlaceLegMode" :options="legOptions" />
            </div>
          </div>
        </AppCard>

        <AwayGoalsOption v-model="awayGoals" />
        <RedrawRoundsOption v-if="!doubleElim" v-model="redrawRounds" />
      </template>

      <template v-else>
        <AppCard
          variant="outlined"
          padding="md"
          :title="t('tournament.create.playoff.qualifierCount')"
        >
          <AppStepper
            v-model="playoffQualifierCount"
            :label="t('tournament.create.playoff.qualifierCount')"
            :min="2"
            :max="props.maxPlayoffQualifiers"
            :hint="t('tournament.create.playoff.qualifierCountHint')"
          />
        </AppCard>

        <AppCard variant="outlined" padding="md" :title="t('tournament.create.playoff.seedMode')">
          <AppButtonGroup v-model="leaguePlayoffSeedMode" :options="leaguePlayoffSeedOptions" />
        </AppCard>

        <AppCard
          v-if="playoffQualifierCount >= DOUBLE_ELIM_MIN_TEAMS"
          variant="outlined"
          padding="md"
          :title="t('tournament.create.options')"
        >
          <div class="form-option form-option--clickable" @click="doubleElim = !doubleElim">
            <div class="form-option-text">
              <span class="form-option-label">{{ t("tournament.create.doubleElim") }}</span>
              <span class="form-option-hint">{{ t("tournament.create.doubleElimHint") }}</span>
            </div>
            <AppToggle
              v-model="doubleElim"
              :aria-label="t('tournament.create.doubleElim')"
              @click.stop
            />
          </div>
        </AppCard>

        <AppCard
          variant="outlined"
          padding="md"
          :title="t('tournament.settingsPage.legsPerMatch.title')"
        >
          <div class="form-rows">
            <div v-for="stage in visibleStages" :key="stage" class="form-row">
              <span class="form-label">{{ t(STAGE_LABEL_KEYS[stage]) }}</span>
              <AppButtonGroup v-model="roundLegModes[stage]" :options="legOptions" />
            </div>
            <div class="form-row">
              <span class="form-label">{{ t("tournament.settingsPage.legsPerMatch.final") }}</span>
              <AppButtonGroup v-model="finalLegMode" :options="legOptions" />
            </div>
          </div>
        </AppCard>

        <AwayGoalsOption v-model="awayGoals" />
        <RedrawRoundsOption v-if="!doubleElim" v-model="redrawRounds" />
      </template>
    </div>

    <template #footer>
      <AppButton variant="filled" block @click="handleSave">{{ t("common.save") }}</AppButton>
    </template>
  </AppModal>
</template>

<style src="./create.css"></style>
