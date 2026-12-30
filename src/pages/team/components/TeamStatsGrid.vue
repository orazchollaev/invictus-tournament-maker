<script setup lang="ts">
/** Everything the team has played: the headline numbers, how the results split, and the goals. */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppBigStats, AppCard, AppStatList } from "@/shared/ui"

const props = defineProps<{
  stats: {
    played: number
    wins: number
    draws: number
    losses: number
    gf: number
    ga: number
    winRate: number
  }
  titles: number
}>()

const { t } = useI18n()

const headline = computed(() => [
  { label: t("teams.detail.played"), value: props.stats.played },
  { label: t("teams.detail.winRate"), value: `${props.stats.winRate}%` },
  { label: t("teams.detail.titles"), value: props.titles },
])
const results = computed(() => [
  { key: "win", label: t("teams.detail.wins"), n: props.stats.wins },
  { key: "draw", label: t("teams.detail.draws"), n: props.stats.draws },
  { key: "loss", label: t("teams.detail.losses"), n: props.stats.losses },
])
const goals = computed(() => [
  { label: t("teams.detail.goalsFor"), value: props.stats.gf },
  { label: t("teams.detail.goalsAgainst"), value: props.stats.ga },
  {
    label: t("history.stats.goalsPerMatch"),
    value: (props.stats.gf / (props.stats.played || 1)).toFixed(2),
  },
])
</script>

<template>
  <AppCard :title="t('teams.detail.allStats')">
    <AppBigStats :items="headline" />
    <div class="split" aria-hidden="true">
      <template v-for="r in results" :key="r.key">
        <i v-if="r.n" :class="r.key" :style="{ flex: r.n }" />
      </template>
    </div>
    <ul class="results">
      <li v-for="r in results" :key="r.key">
        <strong>{{ r.n }}</strong>
        {{ r.label }}
      </li>
    </ul>
  </AppCard>

  <AppCard :title="t('playerDetail.goals')">
    <AppStatList :items="goals" />
  </AppCard>
</template>

<style scoped>
.split {
  display: flex;
  gap: 2px;
  height: 12px;
  margin: 0 var(--sp-3);
  border-radius: var(--radius-pill);
  background: var(--fill-1);
  overflow: hidden;
}
.win {
  background: var(--success);
}
.draw {
  background: var(--draw);
}
.loss {
  background: var(--danger);
}
.results {
  display: flex;
  justify-content: space-between;
  gap: var(--sp-2);
  margin: 0;
  padding: var(--sp-2) var(--sp-3) var(--sp-3);
  list-style: none;
  font-size: var(--fs-sm);
}
</style>
