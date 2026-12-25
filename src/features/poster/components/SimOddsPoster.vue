<script setup lang="ts">
/**
 * Monte Carlo title odds as a shareable card: the favourites with their win
 * percentage. Square (1080×1080) or a 1080×1920 story with more rows.
 */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import PosterBrand from "./PosterBrand.vue"

const props = defineProps<{
  tournament: Tournament
  /** Sorted favourites first. */
  stats: { teamId: string; wins: number }[]
  runs: number
  teamById: (id: string) => Team | undefined
  story?: boolean
}>()

const { t } = useI18n()

const rows = computed(() =>
  props.stats.slice(0, props.story ? 14 : 8).map((s) => ({
    team: props.teamById(s.teamId),
    teamId: s.teamId,
    pct: props.runs ? (s.wins / props.runs) * 100 : 0,
  }))
)
const top = computed(() => Math.max(...rows.value.map((r) => r.pct), 1))
</script>

<template>
  <article class="odds" :class="{ 'odds--story': story }">
    <header class="odds-head">
      <h1 class="odds-name">{{ tournament.name }}</h1>
      <p class="odds-meta">
        {{ t("shareImage.oddsTitle") }} ·
        {{ t("shareImage.oddsRuns", { n: runs.toLocaleString() }) }}
      </p>
    </header>
    <ol class="odds-list">
      <li v-for="(row, i) in rows" :key="row.teamId" class="odds-row">
        <span class="odds-rank">{{ i + 1 }}</span>
        <TeamCrest v-if="row.team" :team="row.team" :size="story ? 64 : 52" />
        <div class="odds-main">
          <span class="odds-team">{{ row.team?.name ?? row.teamId }}</span>
          <div class="odds-track">
            <div
              class="odds-bar"
              :style="{
                width: `${(row.pct / top) * 100}%`,
                background: row.team?.color ?? 'var(--accent)',
              }"
            />
          </div>
        </div>
        <span class="odds-pct">{{ row.pct.toFixed(1) }}%</span>
      </li>
    </ol>
    <footer class="odds-foot"><PosterBrand /></footer>
  </article>
</template>

<style scoped>
/* A fixed-size image, never a responsive page: plain pixels, not type-scale tokens. */
.odds {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 1080px;
  height: 1080px;
  padding: 56px;
  background: var(--bg);
  color: var(--text);
  font-family: var(--font);
}
.odds--story {
  height: 1920px;
  padding: 96px 56px;
}
.odds-head {
  padding-bottom: 20px;
  border-bottom: 4px solid var(--accent);
}
.odds-name {
  margin: 0;
  font-size: 48px;
  font-weight: 800;
  line-height: 1.1;
}
.odds-meta {
  margin: 8px 0 0;
  font-size: 22px;
  color: var(--text-muted);
}
.odds-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: space-evenly;
  margin: 0;
  padding: 16px 0;
  list-style: none;
}
.odds-row {
  display: flex;
  align-items: center;
  gap: 18px;
}
.odds-rank {
  width: 40px;
  font-size: 26px;
  font-weight: 700;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.odds-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.odds-team {
  overflow: hidden;
  font-size: 28px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.odds-track {
  height: 14px;
  border-radius: 7px;
  background: var(--surface);
  overflow: hidden;
}
.odds-bar {
  height: 100%;
  border-radius: 7px;
}
.odds-pct {
  min-width: 120px;
  font-size: 32px;
  font-weight: 800;
  text-align: end;
  font-variant-numeric: tabular-nums;
}
.odds-foot {
  font-size: 20px;
  text-align: center;
  color: var(--text-muted);
}
</style>
