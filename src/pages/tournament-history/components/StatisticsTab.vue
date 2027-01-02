<script setup lang="ts">
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppBigStats, AppCard } from "@/shared/ui"
import DuelTile from "@/features/teams/components/DuelTile.vue"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import type { HistoryStats, TeamRef } from "../utils/types"

const props = defineProps<{ stats: HistoryStats }>()

const { t } = useI18n()

const totals = computed(() => [
  { label: t("history.stats.completedSeasons"), value: props.stats.totalSeasons },
  { label: t("history.stats.totalMatches"), value: props.stats.totalMatches },
  { label: t("history.stats.totalGoals"), value: props.stats.totalGoals },
  { label: t("history.stats.goalsPerMatch"), value: props.stats.avgGoals },
])

interface Line {
  label: string
  team: TeamRef
  value: string | number
}

const sections = computed(() => {
  const s = props.stats
  const records: Line[] = []
  if (s.topScoringTeam)
    records.push({
      label: t("history.stats.topScorer"),
      team: s.topScoringTeam,
      value: t("history.stats.goals", { n: s.topScoringTeam.goals }),
    })
  if (s.mostCleanSheets)
    records.push({
      label: t("history.stats.cleanSheets"),
      team: s.mostCleanSheets,
      value: s.mostCleanSheets.count,
    })

  const achievements: Line[] = []
  if (s.currentStreak)
    achievements.push({
      label: t("history.stats.defending"),
      team: s.currentStreak,
      value: t("history.stats.consecutive", { n: s.currentStreak.count }),
    })
  if (s.firstChampion)
    achievements.push({
      label: t("history.stats.firstChampion"),
      team: s.firstChampion,
      value: t("history.stats.season", { n: s.firstChampion.season }),
    })
  if (s.longestStreak)
    achievements.push({
      label: t("history.stats.longestStreak"),
      team: s.longestStreak,
      value: t("history.stats.inARow", { n: s.longestStreak.count }),
    })

  return [
    { title: t("history.stats.records"), lines: records },
    { title: t("history.stats.achievements"), lines: achievements },
  ].filter((section) => section.lines.length)
})
</script>

<template>
  <div class="stack">
    <AppCard>
      <AppBigStats class="totals" :items="totals" />
    </AppCard>

    <DuelTile
      v-if="stats.biggestWin"
      :winner="stats.biggestWin.winner"
      :loser="stats.biggestWin.loser"
      :score="stats.biggestWin.score"
      :label="t('history.stats.biggestWin')"
    />

    <AppCard v-for="section in sections" :key="section.title" :title="section.title">
      <div v-for="line in section.lines" :key="line.label" class="row">
        <TeamCrest :team="line.team" :size="40" />
        <span class="text">
          <strong>{{ line.team.name }}</strong>
          <small>{{ line.label }}</small>
        </span>
        <span class="value">{{ line.value }}</span>
      </div>
    </AppCard>
  </div>
</template>

<style scoped src="@/features/teams/components/list-row.css"></style>
<style scoped>
.stack {
  display: grid;
  gap: var(--sp-2);
}
.totals {
  padding: var(--sp-4) 0;
}
@media (max-width: 600px) {
  .totals {
    grid-auto-flow: row;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--sp-4) 0;
  }
}
</style>
