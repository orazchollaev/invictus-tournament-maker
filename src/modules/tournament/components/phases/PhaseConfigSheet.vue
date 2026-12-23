<script setup lang="ts">
/**
 * One phase's own settings, opened from its node on the blueprint.
 *
 * Built from the same field components the fixed-format modals are built from
 * (ScoringFields, TiebreakerField, AppStepper, AppButtonGroup) rather than
 * wrapping those modals whole: a phase has no qualifier count and no draw
 * ceremony — the edge decides who advances — so the modals' own payloads carry
 * fields that would have no meaning here.
 *
 * Nothing is written back until Save; closing any other way discards the
 * draft, the same rule the create page's config modals follow.
 */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { AppButton, AppSheet } from "@/components/ui"
import { phaseEntrantCount, PHASE_MIN_TEAMS } from "@/engine"
import type {
  EntrantPlacement,
  PhaseConfig,
  PhaseEntrants,
  TournamentPhase,
} from "@/modules/tournament/types"
import { phaseConfigDraft, savedPhaseConfig } from "@/modules/tournament/utils/phaseConfigDraft"
import PhaseEntrantsFields from "./PhaseEntrantsFields.vue"
import PhaseGroupFields from "./PhaseGroupFields.vue"
import PhaseKnockoutFields from "./PhaseKnockoutFields.vue"
import PhaseLeagueFields from "./PhaseLeagueFields.vue"
import PhasePlayoffFields from "./PhasePlayoffFields.vue"
import PhaseSwissFields from "./PhaseSwissFields.vue"

const props = defineProps<{
  phase: TournamentPhase
  /** How many teams reach this phase — every limit below is measured against it. */
  intake: number
  /** View-only: opened from a locked (already-drawn) tournament's settings. No Save. */
  readonly?: boolean
  /** The starting phase takes the tournament's own field: no direct entrants there. */
  isEntry?: boolean
}>()

const emit = defineEmits<{ save: [PhaseConfig, PhaseEntrants | undefined]; close: [] }>()

const { t } = useI18n()
const sheetRef = ref<InstanceType<typeof AppSheet>>()

const draft = ref(phaseConfigDraft(props.phase.config))
const entrantCount = ref(phaseEntrantCount(props.phase))
const entrantPlacement = ref<EntrantPlacement>(props.phase.entrants?.placement ?? "top")

/**
 * The intake as it will be once this draft is saved. The prop counts the
 * phase's saved entrants, so a change to that number here has to be reflected
 * straight away — every limit is measured against it.
 */
const draftIntake = computed(
  () => props.intake - phaseEntrantCount(props.phase) + (props.isEntry ? 0 : entrantCount.value)
)
const teamCount = computed(() => Math.max(draftIntake.value, PHASE_MIN_TEAMS[props.phase.kind]))

function handleSave() {
  const entrants =
    props.isEntry || entrantCount.value <= 0
      ? undefined
      : { count: entrantCount.value, placement: entrantPlacement.value }
  emit("save", savedPhaseConfig(draft.value, teamCount.value), entrants)
  sheetRef.value?.close()
}
</script>

<template>
  <!-- Capped so the body scrolls inside the sheet instead of the sheet growing
       past the screen: a group phase's settings run to four cards. -->
  <AppSheet
    ref="sheetRef"
    :title="phase.name"
    :subtitle="t('tournament.phases.config.intake', { count: draftIntake })"
    max-height="min(86vh, 720px)"
    max-height-mobile="86vh"
    @close="emit('close')"
  >
    <div class="phase-config" :class="{ 'phase-config--readonly': readonly }">
      <PhaseGroupFields
        v-if="draft.kind === 'group'"
        v-model:config="draft.group"
        :team-count="teamCount"
      />
      <PhaseLeagueFields
        v-else-if="draft.kind === 'league'"
        v-model:config="draft.league"
        :team-count="teamCount"
      />
      <PhaseSwissFields
        v-else-if="draft.kind === 'swiss'"
        v-model:config="draft.swiss"
        :team-count="teamCount"
      />
      <PhasePlayoffFields
        v-else-if="draft.kind === 'playoff'"
        v-model:config="draft.playoff"
        :team-count="teamCount"
        :intake="draftIntake"
      />
      <PhaseKnockoutFields v-else v-model:config="draft.knockout" :team-count="teamCount" />

      <!-- The starting phase takes the tournament's own field, so it simply has
           no direct-entrant settings; a note saying so was only noise. -->
      <PhaseEntrantsFields
        v-if="!isEntry"
        v-model:count="entrantCount"
        v-model:placement="entrantPlacement"
      />
    </div>

    <template v-if="!readonly" #footer>
      <div class="phase-sheet-footer">
        <AppButton variant="filled" block @click="handleSave">
          {{ t("common.save") }}
        </AppButton>
      </div>
    </template>
  </AppSheet>
</template>

<style scoped src="./phases.css"></style>
