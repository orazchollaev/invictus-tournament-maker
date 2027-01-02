<script setup lang="ts">
/** Everything the team has played: the headline numbers, how the results split, and the goals. */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import WdlBar from "@/features/teams/components/WdlBar.vue"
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
    <WdlBar class="record" :wins="stats.wins" :draws="stats.draws" :losses="stats.losses" />
  </AppCard>

  <AppCard :title="t('playerDetail.goals')">
    <AppStatList :items="goals" />
  </AppCard>
</template>

<style scoped>
.record {
  padding: 0 var(--card-x) var(--sp-4);
}
</style>
