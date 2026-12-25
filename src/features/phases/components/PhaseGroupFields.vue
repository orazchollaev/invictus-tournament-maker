<script setup lang="ts">
import { computed, watch } from "vue"
import { useI18n } from "vue-i18n"
import { AppButtonGroup, AppCard, AppStepper } from "@/shared/ui"
import ScoringFields from "@/features/format/components/ScoringFields.vue"
import TiebreakerField from "@/features/format/components/TiebreakerField.vue"
import { useGroupSizeHint } from "@/features/format/composables/useGroupSizeHint"
import { useLegOptions } from "@/features/format/composables/useLegOptions"
import type { PhaseGroupConfig } from "@/domain/types/tournament"
import { fitGroupConfig, phaseLimits } from "../utils/phaseConfigDraft"

const props = defineProps<{ teamCount: number }>()
const config = defineModel<PhaseGroupConfig>("config", { required: true })

const { t } = useI18n()
const { multiLegOptions } = useLegOptions()

const maxGroups = computed(() => phaseLimits.groups(props.teamCount))
const maxQualifiers = computed(() =>
  phaseLimits.qualifiersPerGroup(props.teamCount, config.value.groupCount)
)
const groupSizeHint = useGroupSizeHint(
  () => props.teamCount,
  () => config.value.groupCount
)

// A wildcard is the best of the teams that just missed out, so it only exists
// while at least one place per group is still missing out.
const showWildcards = computed(() => config.value.qualifiersPerGroup < maxQualifiers.value)

/** How many teams leave this phase — the number the next one is sized from. */
const groupAdvancing = computed(
  () =>
    config.value.groupCount * config.value.qualifiersPerGroup +
    (showWildcards.value ? config.value.wildcardCount : 0)
)

// The intake moves as the phase is edited, so a draft that was valid a moment
// ago has to be pulled back inside the new limits rather than saved as-is.
watch([maxGroups, maxQualifiers, showWildcards, () => config.value.groupCount], () => {
  Object.assign(config.value, fitGroupConfig(config.value, props.teamCount))
})

const seedModeOptions = computed(() => [
  { value: "seeded" as const, label: t("common.seeded") },
  { value: "random" as const, label: t("common.random") },
])
</script>

<template>
  <AppCard variant="outlined" padding="md" :title="t('tournament.phases.config.shape')">
    <div class="form-rows">
      <AppStepper
        v-model="config.groupCount"
        :label="t('tournament.phases.config.groupCount')"
        :min="2"
        :max="maxGroups"
        :hint="groupSizeHint"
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
        <AppButtonGroup v-model="config.legMode" :options="multiLegOptions" />
      </div>
    </div>
  </AppCard>

  <AppCard variant="outlined" padding="md" :title="t('tournament.phases.config.qualification')">
    <div class="form-rows">
      <AppStepper
        v-model="config.qualifiersPerGroup"
        :label="t('tournament.phases.config.qualifiersPerGroup')"
        :min="1"
        :max="maxQualifiers"
      />
      <AppStepper
        v-if="showWildcards"
        v-model="config.wildcardCount"
        :label="t('tournament.phases.config.wildcards')"
        :hint="t('tournament.phases.config.wildcardsHint')"
        :min="0"
        :max="config.groupCount"
      />
    </div>
    <p class="phase-config-note">
      {{ t("tournament.phases.config.advancing", { count: groupAdvancing }) }}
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
