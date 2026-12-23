<script setup lang="ts">
/** How the season went for the managed side, once there is nothing left to play. */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { TeamBadge } from "@/modules/teams/components"
import { useTeamsStore } from "@/modules/teams/store"
import { usePlayersStore } from "@/modules/players/store"
import { useRawTournament } from "@/modules/tournament/composables/useRawTournament"
import { managerHighlights, managerSeason } from "@/modules/tournament/utils/managerCareer"
import type { Tournament } from "@/modules/tournament/types"

const props = defineProps<{ tournament: Tournament }>()

const { t } = useI18n()
const rawOf = useRawTournament()
const teamsStore = useTeamsStore()
const playersStore = usePlayersStore()

const season = computed(() => managerSeason(rawOf(props.tournament)))
const highlights = computed(() => managerHighlights(rawOf(props.tournament)))

const figures = computed(() => {
  const s = season.value
  if (!s) return []
  return [
    { label: t("history.table.won"), value: s.won },
    { label: t("history.table.drawn"), value: s.drawn },
    { label: t("history.table.lost"), value: s.lost },
    { label: t("history.table.goalsFor"), value: s.gf },
    { label: t("history.table.goalsAgainst"), value: s.ga },
  ]
})

const biggestWin = computed(() => {
  const win = highlights.value.biggestWin
  return win && { ...win, opponent: teamsStore.teams.find((tm) => tm.id === win.opponentId) }
})
const topScorer = computed(() => {
  const top = highlights.value.topScorer
  const name = top && playersStore.byId(top.playerId)?.name
  return name ? { name, goals: top.goals } : null
})
</script>

<template>
  <div class="ms">
    <div class="ms-title">{{ t("manager.career.seasonSummary") }}</div>
    <dl class="ms-figures">
      <div v-for="f in figures" :key="f.label" class="ms-figure">
        <dt>{{ f.label }}</dt>
        <dd>{{ f.value }}</dd>
      </div>
    </dl>
    <p v-if="biggestWin" class="ms-line">
      <span class="ms-key">{{ t("awards.biggestWin") }}</span>
      <TeamBadge :team="biggestWin.opponent" :size="16" class="ms-name" />
      <bdi class="ms-score">{{ biggestWin.gf }}–{{ biggestWin.ga }}</bdi>
    </p>
    <p v-if="topScorer" class="ms-line">
      <span class="ms-key">{{ t("awards.topScorer") }}</span>
      <span class="ms-name">{{ topScorer.name }}</span>
      <span class="ms-score">{{ topScorer.goals }}</span>
    </p>
  </div>
</template>

<style scoped>
.ms-title {
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--text-muted);
}
.ms-figures {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(60px, 1fr));
  gap: var(--sp-2);
  margin: var(--sp-2) 0;
}
.ms-figure {
  display: flex;
  flex-direction: column-reverse;
  justify-content: flex-end;
  text-align: center;
}
.ms-figure dt {
  font-size: var(--fs-xs);
  color: var(--text-muted);
}
.ms-figure dd {
  margin: 0;
  font-size: var(--fs-lg);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.ms-line {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  margin: var(--sp-1) 0 0;
  font-size: var(--fs-sm);
}
.ms-key {
  flex-shrink: 0;
  color: var(--text-muted);
}
.ms-name {
  min-width: 0;
  margin-inline-start: auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ms-score {
  flex-shrink: 0;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
</style>
