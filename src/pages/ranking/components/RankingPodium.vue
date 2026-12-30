<script setup lang="ts">
/** The top three in their own colours, the leader in the middle and tallest.
 * Tapping one opens the matches that moved its rating, under the podium. */
import { computed, ref } from "vue"
import type { EloRow } from "@/domain"
import type { Team } from "@/domain/types/team"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import { AppCard, AppTile } from "@/shared/ui"
import { teamColorVars } from "@/shared/constants/tournamentColors"
import RankingHistory from "./RankingHistory.vue"

/** `top` holds the best three, best first. */
const props = defineProps<{ top: { row: EloRow; team: Team }[]; teams: Team[] }>()

const openId = ref<string | null>(null)
const opened = computed(() => props.top.find((p) => p.team.id === openId.value))
</script>

<template>
  <div class="podium">
    <!-- In rank order for the keyboard and a screen reader; CSS puts the leader in the middle. -->
    <AppTile
      v-for="({ row, team }, i) in top"
      :key="team.id"
      :colors="teamColorVars(team)"
      class="step"
      :class="`step--${i + 1}`"
      :aria-expanded="openId === team.id"
      @click="openId = openId === team.id ? null : team.id"
    >
      <span>{{ i + 1 }}.</span>
      <TeamCrest :team="team" :size="i ? 42 : 52" />
      <span class="name">{{ team.name }}</span>
      <strong>{{ Math.round(row.rating) }}</strong>
    </AppTile>
  </div>
  <AppCard v-if="opened" :title="opened.team.name">
    <RankingHistory :row="opened.row" :teams="teams" />
  </AppCard>
</template>

<style scoped>
.podium {
  display: grid;
  grid-template-columns: 1fr 1.15fr 1fr;
  align-items: end;
  gap: var(--sp-2);
}
.step {
  align-items: center;
  justify-content: flex-end;
  gap: var(--sp-1-5);
  padding: var(--sp-3) var(--sp-1-5);
  /* A white team's step would melt into a light page. */
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text) 10%, transparent);
  font-weight: 600;
  text-align: center;
}
.step--1 {
  order: 2;
  min-height: 200px;
}
.step--2 {
  order: 1;
  min-height: 172px;
}
.step--3 {
  order: 3;
  min-height: 152px;
}
.name {
  display: -webkit-box;
  max-width: 100%;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow-wrap: anywhere;
  line-height: 1.2;
}
.step strong {
  font-size: var(--fs-lg);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.1;
}
</style>
