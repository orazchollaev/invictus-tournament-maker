<script setup lang="ts">
import { ref } from "vue"
import { ChevronDown, Trophy } from "@lucide/vue"
import { useI18n } from "vue-i18n"
import { AppBigStats, AppCard } from "@/shared/ui"
import { useRevealOnScroll } from "@/shared/composables/useRevealOnScroll"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import WdlBar from "@/features/teams/components/WdlBar.vue"
import { formatGoalDiff } from "@/features/standings/utils/standingsColumns"
import type { TeamStatEntry } from "../utils/types"

const props = defineProps<{ teams: TeamStatEntry[] }>()

const { t } = useI18n()
const expanded = ref<string | null>(null)

const sentinel = ref<HTMLElement | null>(null)
const { shown } = useRevealOnScroll(sentinel, () => props.teams, 50)

function toggle(teamId: string) {
  expanded.value = expanded.value === teamId ? null : teamId
}

function summary(row: TeamStatEntry) {
  return [
    `${row.seasons} ${t("common.season", row.seasons === 1 ? 1 : 2)}`,
    `${t("history.table.won")} ${row.won}`,
    formatGoalDiff(row.gd),
  ].join(" · ")
}

function headline(row: TeamStatEntry) {
  return [
    { label: t("history.table.matchesPlayed"), value: row.played },
    { label: t("playerDetail.goals"), value: `${row.gf}–${row.ga}` },
    { label: t("history.table.cleanSheets"), value: row.cleanSheets },
  ]
}
</script>

<template>
  <AppCard>
    <template v-for="row in shown" :key="row.teamId">
      <button
        type="button"
        class="row"
        :aria-expanded="expanded === row.teamId"
        @click="toggle(row.teamId)"
      >
        <TeamCrest :team="row" :size="40" />
        <span class="text">
          <strong>{{ row.name }}</strong>
          <small>{{ summary(row) }}</small>
        </span>
        <span v-if="row.titles" class="value">
          <Trophy :size="18" :aria-label="t('history.table.titles')" />
          {{ row.titles }}
        </span>
        <ChevronDown :size="18" class="chevron" :class="{ open: expanded === row.teamId }" />
      </button>

      <div v-if="expanded === row.teamId" class="details">
        <AppBigStats :items="headline(row)" />
        <WdlBar class="record" :wins="row.won" :draws="row.drawn" :losses="row.lost" />
        <table>
          <thead>
            <tr>
              <th>{{ t("history.table.season") }}</th>
              <th :title="t('history.table.played')">P</th>
              <th :title="t('history.table.won')">W</th>
              <th :title="t('history.table.drawn')">D</th>
              <th :title="t('history.table.lost')">L</th>
              <th :title="t('history.table.goalDiff')">GD</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in row.seasonBreakdown" :key="s.season">
              <td>{{ s.season }}</td>
              <td>{{ s.played }}</td>
              <td>{{ s.won }}</td>
              <td>{{ s.drawn }}</td>
              <td>{{ s.lost }}</td>
              <td>{{ formatGoalDiff(s.gd) }}</td>
              <td>
                <Trophy v-if="s.title" :size="15" :aria-label="t('history.table.champion')" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </AppCard>
  <div ref="sentinel" />
</template>

<style scoped src="@/features/teams/components/list-row.css"></style>
<style scoped>
.chevron {
  flex: none;
  color: var(--text-muted);
  transition: rotate var(--dur-fast) var(--ease);
}
.chevron.open {
  rotate: 180deg;
}
.details {
  padding: var(--sp-3) 0;
  background: var(--fill-1);
}
.record {
  padding: 0 var(--sp-4) var(--sp-3);
}
table {
  border-collapse: collapse;
  font-size: var(--fs-sm);
  font-variant-numeric: tabular-nums;
}
th,
td {
  height: 34px;
  padding: 0;
  border: 0;
  text-align: center;
}
th {
  background: none;
  font-size: var(--fs-xs);
  font-weight: 500;
}
th:first-child,
td:first-child {
  padding-inline-start: var(--sp-4);
  text-align: start;
}
td svg {
  display: block;
  margin: auto;
}
</style>
