<script setup lang="ts">
/** How often each team finished in each place of its own table (league, tier or group). */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { ListOrdered } from "@lucide/vue"
import { AppCard, AppIcon, AppTable } from "@/components/ui"
import { TeamBadge } from "@/modules/teams/components"
import type { Team } from "@/modules/teams/types"
import type { TeamSimStats } from "@/engine/monteCarlo"
import { averagePosition } from "@/modules/tournament/utils/simStages"

const props = defineProps<{
  stats: TeamSimStats[]
  runs: number
  teamById: (id: string) => Team | undefined
}>()

const { t } = useI18n()

const places = computed(() => props.stats[0]?.positions.length ?? 0)

const rows = computed(() =>
  props.stats.map((s) => ({ s, avg: averagePosition(s.positions) })).sort((a, b) => a.avg - b.avg)
)

function share(n: number) {
  return props.runs ? n / props.runs : 0
}

function pct(n: number) {
  if (!n) return "–"
  const p = share(n) * 100
  return (p < 10 ? p.toFixed(1) : p.toFixed(0)) + "%"
}

function heat(n: number) {
  return { "--heat": `${Math.round(share(n) * 55)}%` }
}
</script>

<template>
  <AppCard>
    <template #title>
      <AppIcon :icon="ListOrdered" size="md" />
      {{ t("tournament.simulationResults.positionsTitle") }}
    </template>
    <p class="sim-hint">{{ t("tournament.simulationResults.positionsHint") }}</p>
    <AppTable>
      <thead>
        <tr>
          <th class="col-team">{{ t("common.team") }}</th>
          <th class="col-stat">{{ t("tournament.simulationResults.avgPos") }}</th>
          <th v-for="p in places" :key="p" class="col-stat col-place">{{ p }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="{ s, avg } in rows" :key="s.teamId">
          <td class="col-team">
            <TeamBadge v-if="teamById(s.teamId)" :team="teamById(s.teamId)!" :size="14" />
            <span v-else>{{ s.teamId }}</span>
          </td>
          <td class="col-stat stat-win">{{ avg.toFixed(1) }}</td>
          <td
            v-for="(count, i) in s.positions"
            :key="i"
            class="col-stat col-place heat"
            :style="heat(count)"
          >
            {{ pct(count) }}
          </td>
        </tr>
      </tbody>
    </AppTable>
  </AppCard>
</template>

<style scoped src="./simulation.css"></style>
