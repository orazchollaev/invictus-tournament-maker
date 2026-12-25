<script setup lang="ts">
import { useI18n } from "vue-i18n"
import { AppNumberInput } from "@/shared/ui"
import { MAX_GOALS } from "@/domain/core/limits"
import TeamBadge from "@/features/teams/components/TeamBadge.vue"
import type { Team } from "@/domain/types/team"

/** The two score steppers, and the shootout's two under them when a level tie needs one. */
defineProps<{
  homeTeam: Team | null | undefined
  awayTeam: Team | null | undefined
  showPens: boolean
  /** The shootout is level, which no shootout can end as. */
  pensTied: boolean
}>()

const home = defineModel<number>("home", { required: true })
const away = defineModel<number>("away", { required: true })
const penHome = defineModel<number>("penHome", { required: true })
const penAway = defineModel<number>("penAway", { required: true })

const { t } = useI18n()
</script>

<template>
  <div class="ms-body">
    <div class="ms-side">
      <TeamBadge :team="homeTeam" :size="20" class="ms-team" />
      <AppNumberInput
        v-model="home"
        editable
        :min="0"
        :max="MAX_GOALS"
        value-width="sm"
        class="ms-stepper"
      />
    </div>

    <div class="ms-side">
      <TeamBadge :team="awayTeam" :size="20" class="ms-team" />
      <AppNumberInput
        v-model="away"
        editable
        :min="0"
        :max="MAX_GOALS"
        value-width="sm"
        class="ms-stepper"
      />
    </div>

    <div v-if="showPens" class="ms-pens">
      <div class="ms-pens-head">
        <span class="ms-pens-title">{{ t("matchScore.penalties") }}</span>
        <span class="ms-pens-hint">{{ t("matchScore.penaltiesHint") }}</span>
      </div>
      <div class="ms-side">
        <TeamBadge :team="homeTeam" :size="16" class="ms-team" />
        <AppNumberInput
          v-model="penHome"
          editable
          :min="0"
          :max="MAX_GOALS"
          value-width="sm"
          class="ms-stepper"
        />
      </div>
      <div class="ms-side">
        <TeamBadge :team="awayTeam" :size="16" class="ms-team" />
        <AppNumberInput
          v-model="penAway"
          editable
          :min="0"
          :max="MAX_GOALS"
          value-width="sm"
          class="ms-stepper"
        />
      </div>
      <p v-if="pensTied" class="ms-pens-warn">{{ t("matchScore.penaltiesTied") }}</p>
    </div>
  </div>
</template>

<style scoped>
.ms-body {
  padding: var(--sp-3);
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.ms-side {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  padding: var(--sp-2) var(--sp-2) var(--sp-2) var(--sp-3);
  border: 1px solid var(--border-light);
  border-radius: var(--radius);
  background: var(--bg);
}
.ms-team {
  min-width: 0;
  overflow: hidden;
}
.ms-stepper {
  flex-shrink: 0;
}

.ms-pens {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  margin-top: var(--sp-1);
  padding-top: var(--sp-3);
  border-top: 1px dashed var(--border);
}
.ms-pens-head {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.ms-pens-title {
  font-family: var(--font-ui);
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--accent-2);
}
.ms-pens-hint,
.ms-pens-warn {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
.ms-pens-warn {
  color: var(--danger);
}

@media (max-width: 600px) {
  .ms-side {
    padding: var(--sp-3);
  }
}
</style>
