<script setup lang="ts">
import { computed } from "vue"
import type { League, Tournament } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import LeagueStandingsTable, { type StandingsBand } from "./LeagueStandingsTable.vue"

const props = defineProps<{
  tournament: Tournament
  teams: Team[]
  leagueOverride?: League
  relegationCountOverride?: number
  promotionCount?: number
  playoffQualifierCount?: number
  promotionPlayoffRange?: { fromRank: number; toRank: number }
  /** Custom format: which places go to which next phase. */
  bands?: StandingsBand[]
}>()

const league = computed(() => props.leagueOverride ?? props.tournament.league!)
const matchdays = computed(() => league.value.matchdays)
const standings = computed(() => league.value.standings)
const matches = computed(() => matchdays.value.flatMap((md) => md.matches))
const relegationCount = computed(() => props.relegationCountOverride ?? 0)
const isFinished = computed(() => !!props.tournament.winnerId)
</script>

<template>
  <LeagueStandingsTable
    :standings="standings"
    :teams="teams"
    :is-finished="isFinished"
    :matches="matches"
    :promotion-count="promotionCount"
    :playoff-qualifier-count="playoffQualifierCount"
    :promotion-playoff-range="promotionPlayoffRange"
    :relegation-count="relegationCount"
    :bands="bands"
  />
</template>
