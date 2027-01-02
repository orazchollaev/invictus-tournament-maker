<script setup lang="ts">
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppCard } from "@/shared/ui"
import { teamColorVars } from "@/shared/constants/tournamentColors"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import type { LeagueSeasonEntry } from "../utils/types"

const props = defineProps<{ seasons: LeagueSeasonEntry[] }>()

const { t } = useI18n()

/** Newest season first. */
const rows = computed(() =>
  [...props.seasons].reverse().map((s) => ({
    season: s.season,
    first: s.first,
    others: [s.second, s.third].flatMap((team, i) => (team ? [{ place: i + 2, team }] : [])),
  }))
)
</script>

<template>
  <div class="tiles">
    <AppCard v-for="entry in rows" :key="entry.season">
      <div class="champion" :style="teamColorVars(entry.first ?? undefined)">
        <span>{{ t("history.stats.season", { n: entry.season }) }}</span>
        <div v-if="entry.first" class="who">
          <TeamCrest :team="entry.first" :size="48" />
          <strong>{{ entry.first.name }}</strong>
          <span class="points">
            <b>{{ entry.first.pts }}</b>
            {{ t("history.table.points") }}
          </span>
        </div>
      </div>
      <div v-for="{ place, team } in entry.others" :key="place" class="row">
        <span class="rank">{{ place }}</span>
        <TeamCrest :team="team" :size="30" />
        <span class="text">
          <strong>{{ team.name }}</strong>
        </span>
        <span class="value">{{ team.pts }}</span>
      </div>
    </AppCard>
  </div>
</template>

<style scoped src="@/features/teams/components/list-row.css"></style>
<style scoped src="./history-tiles.css"></style>
<style scoped>
.champion {
  display: grid;
  gap: 14px;
  padding: var(--sp-4);
  --crest-ring: var(--t-ink);
  background: var(--t-color);
  color: var(--t-ink);
  font-size: var(--fs-base);
  font-weight: 600;
}
.who {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}
.who strong {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 22px;
  letter-spacing: -0.02em;
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.points {
  display: grid;
  justify-items: end;
  font-size: var(--fs-sm);
  font-weight: 500;
}
.points b {
  font-size: 34px;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.04em;
  line-height: 1;
}
.row {
  min-height: 50px;
}
</style>
