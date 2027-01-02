<script setup lang="ts">
/** How the season went for the managed side, once there is nothing left to play. */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppBigStats, AppCard, AppStatList } from "@/shared/ui"
import WdlBar from "@/features/teams/components/WdlBar.vue"
import { useTeamsStore } from "@/data/teams/store"
import { usePlayersStore } from "@/data/players/store"
import { useRawTournament } from "@/data/tournament/useRawTournament"
import { managerHighlights, managerSeason } from "@/domain/manager/managerCareer"
import type { Tournament } from "@/domain/types/tournament"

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
    { label: t("history.table.matchesPlayed"), value: s.won + s.drawn + s.lost },
    { label: t("history.table.goalsFor"), value: s.gf },
    { label: t("history.table.goalsAgainst"), value: s.ga },
  ]
})

const records = computed(() => {
  const { biggestWin, topScorer } = highlights.value
  const opponent = teamsStore.teams.find((tm) => tm.id === biggestWin?.opponentId)
  const scorer = topScorer && playersStore.byId(topScorer.playerId)?.name
  return [
    ...(biggestWin
      ? [
          {
            label: [t("awards.biggestWin"), opponent?.name].filter(Boolean).join(" · "),
            value: `${biggestWin.gf}–${biggestWin.ga}`,
          },
        ]
      : []),
    ...(topScorer && scorer
      ? [{ label: `${t("awards.topScorer")} · ${scorer}`, value: topScorer.goals }]
      : []),
  ]
})
</script>

<template>
  <AppCard v-if="season" :title="t('manager.career.seasonSummary')">
    <AppBigStats :items="figures" />
    <WdlBar class="record" :wins="season.won" :draws="season.drawn" :losses="season.lost" />
    <AppStatList v-if="records.length" :items="records" />
  </AppCard>
</template>

<style scoped>
.record {
  padding: 0 var(--sp-3) var(--sp-2);
}
</style>
