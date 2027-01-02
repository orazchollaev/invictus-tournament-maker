<script setup lang="ts">
/** The top three. Tapping one opens the matches that moved its rating, under the podium. */
import { computed, ref } from "vue"
import type { EloRow } from "@/domain"
import type { Team } from "@/domain/types/team"
import TeamPodium from "@/features/teams/components/TeamPodium.vue"
import { AppCard } from "@/shared/ui"
import RankingHistory from "./RankingHistory.vue"

/** `top` holds the best three, best first. */
const props = defineProps<{ top: { row: EloRow; team: Team }[]; teams: Team[] }>()

const openId = ref<string | null>(null)
const opened = computed(() => props.top.find((p) => p.team.id === openId.value))
const items = computed(() =>
  props.top.map(({ row, team }) => ({ key: team.id, team, value: Math.round(row.rating) }))
)
</script>

<template>
  <TeamPodium
    :items="items"
    :expanded="openId"
    @pick="(id) => (openId = openId === id ? null : id)"
  />
  <AppCard v-if="opened" :title="opened.team.name">
    <RankingHistory :row="opened.row" :teams="teams" />
  </AppCard>
</template>
