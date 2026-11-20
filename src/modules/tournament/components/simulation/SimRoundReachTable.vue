<script setup lang="ts">
/** Each team's chance of reaching every knockout round, first round to title. */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { GitBranch } from "@lucide/vue"
import { AppCard, AppIcon, AppTable } from "@/components/ui"
import { TeamBadge } from "@/modules/teams/components"
import type { Team } from "@/modules/teams/types"
import type { TeamSimStats } from "@/engine/monteCarlo"
import { reachOrder, reachStageKey, reachStageShort } from "@/modules/tournament/utils/simStages"

const props = defineProps<{
  stats: TeamSimStats[]
  runs: number
  teamById: (id: string) => Team | undefined
}>()

const { t } = useI18n()

const columns = computed(() => reachOrder(props.stats[0]?.reach.length ?? 0))

function label(distance: number) {
  const key = reachStageKey(distance)
  return key ? t(key) : reachStageShort(distance)
}

function share(n: number) {
  return props.runs ? n / props.runs : 0
}

function pct(n: number) {
  return (share(n) * 100).toFixed(1) + "%"
}

/** Cells shade with the odds, so the table reads as a heat map at a glance. */
function heat(n: number) {
  return { "--heat": `${Math.round(share(n) * 55)}%` }
}
</script>

<template>
  <AppCard>
    <template #title>
      <AppIcon :icon="GitBranch" size="md" />
      {{ t("tournament.simulationResults.roundsTitle") }}
    </template>
    <AppTable>
      <thead>
        <tr>
          <th class="col-team">{{ t("common.team") }}</th>
          <th v-for="d in columns" :key="d" class="col-stat">{{ label(d) }}</th>
          <th class="col-stat">{{ t("tournament.simulationResults.titleCol") }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="s in stats" :key="s.teamId">
          <td class="col-team">
            <TeamBadge v-if="teamById(s.teamId)" :team="teamById(s.teamId)!" :size="14" />
            <span v-else>{{ s.teamId }}</span>
          </td>
          <td v-for="d in columns" :key="d" class="col-stat heat" :style="heat(s.reach[d] ?? 0)">
            {{ pct(s.reach[d] ?? 0) }}
          </td>
          <td class="col-stat heat stat-win" :style="heat(s.wins)">{{ pct(s.wins) }}</td>
        </tr>
      </tbody>
    </AppTable>
  </AppCard>
</template>

<style scoped src="./simulation.css"></style>
