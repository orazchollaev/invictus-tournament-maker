<script setup lang="ts">
import { useI18n } from "vue-i18n"
import { AppNumberInput } from "@/shared/ui"
import { MAX_GOALS } from "@/domain/core/limits"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import type { Team } from "@/domain/types/team"

/** The scoreboard: a stepper under each team, and a shootout's under those when a level tie needs one. */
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
    <div class="ms-board">
      <div class="ms-half">
        <TeamCrest v-if="homeTeam" :team="homeTeam" :size="36" />
        <span class="ms-name">{{ homeTeam?.name ?? "TBD" }}</span>
        <AppNumberInput v-model="home" editable :min="0" :max="MAX_GOALS" class="ms-goals" />
      </div>
      <div class="ms-half">
        <TeamCrest v-if="awayTeam" :team="awayTeam" :size="36" />
        <span class="ms-name">{{ awayTeam?.name ?? "TBD" }}</span>
        <AppNumberInput v-model="away" editable :min="0" :max="MAX_GOALS" class="ms-goals" />
      </div>

      <template v-if="showPens">
        <div class="ms-pens">
          <strong>{{ t("matchScore.penalties") }}</strong>
          <span>{{ t("matchScore.penaltiesHint") }}</span>
        </div>
        <div class="ms-half ms-half--pens">
          <AppNumberInput v-model="penHome" editable :min="0" :max="MAX_GOALS" class="ms-goals" />
        </div>
        <div class="ms-half ms-half--pens">
          <AppNumberInput v-model="penAway" editable :min="0" :max="MAX_GOALS" class="ms-goals" />
        </div>
      </template>
    </div>
    <p v-if="showPens && pensTied" class="ms-warn">{{ t("matchScore.penaltiesTied") }}</p>
  </div>
</template>

<style scoped>
.ms-body {
  padding: var(--sp-3);
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
/* On the tournament's colour; plain when no tournament is open. The stepper's
   own tokens are re-pointed so it reads as part of the board. */
.ms-board {
  --text: var(--t-ink);
  --accent: var(--t-ink);
  --accent-subtle: color-mix(in srgb, var(--t-ink) 14%, transparent);
  --surface: transparent;
  --fill-1: transparent;
  display: grid;
  grid-template-columns: 1fr 1fr;
  border-radius: var(--radius);
  background: var(--t-color);
  color: var(--t-ink);
}
.ms-half {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-2);
  min-width: 0;
  padding: var(--sp-4) var(--sp-1) var(--sp-3);
}
.ms-half + .ms-half {
  border-inline-start: 1px solid color-mix(in srgb, var(--t-ink) 25%, transparent);
}
.ms-name {
  flex: 1;
  display: flex;
  align-items: center;
  max-width: 100%;
  font-size: var(--fs-md);
  font-weight: 700;
  line-height: 1.2;
  text-align: center;
  overflow-wrap: anywhere;
}
/* The stepper's own capsule would cut the buttons' corners. */
.ms-half .ms-goals {
  border-radius: 0;
}
.ms-goals :deep(.num-btn) {
  width: var(--tap-min);
  height: var(--tap-min);
  border: 0;
  border-radius: var(--radius);
  background: color-mix(in srgb, var(--t-ink) 14%, transparent);
  font-size: 22px;
}
.ms-goals :deep(.num-value) {
  width: 68px;
  height: 60px;
  padding: 0;
  font-size: 50px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
@media (max-width: 350px) {
  .ms-goals :deep(.num-value) {
    width: 52px;
    font-size: 40px;
  }
}

.ms-pens {
  grid-column: 1 / -1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: var(--sp-3) var(--sp-3) 0;
  border-top: 1px solid color-mix(in srgb, var(--t-ink) 25%, transparent);
  font-size: var(--fs-sm);
  text-align: center;
}
.ms-pens strong {
  font-size: var(--fs-md);
}
.ms-half.ms-half--pens {
  padding-top: var(--sp-2);
  border: 0;
}
.ms-half--pens .ms-goals :deep(.num-value) {
  height: 44px;
  font-size: 32px;
}
.ms-warn {
  margin: 0;
  font-size: var(--fs-sm);
  text-align: center;
  color: var(--danger);
}
</style>
