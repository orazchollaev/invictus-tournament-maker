<script setup lang="ts">
/** The finals that came up most often across the runs. */
import { useI18n } from "vue-i18n"
import { Swords } from "@lucide/vue"
import { AppCard, AppIcon } from "@/components/ui"
import { TeamBadge } from "@/modules/teams/components"
import type { Team } from "@/modules/teams/types"
import type { SimFinal } from "@/engine/monteCarlo"

const props = defineProps<{
  finals: SimFinal[]
  runs: number
  teamById: (id: string) => Team | undefined
}>()

const { t } = useI18n()

function pct(n: number) {
  return props.runs ? ((n / props.runs) * 100).toFixed(1) + "%" : "0.0%"
}

function width(n: number) {
  const top = props.finals[0]?.count ?? 0
  return top ? `${Math.round((n / top) * 100)}%` : "0%"
}
</script>

<template>
  <AppCard>
    <template #title>
      <AppIcon :icon="Swords" size="md" />
      {{ t("tournament.simulationResults.finalsTitle") }}
    </template>
    <ol class="sim-finals">
      <li v-for="(f, i) in finals" :key="f.teamIds.join('|')" class="sim-final">
        <span class="sim-final-rank">{{ i + 1 }}</span>
        <div class="sim-final-body">
          <div class="sim-final-teams">
            <TeamBadge v-if="teamById(f.teamIds[0])" :team="teamById(f.teamIds[0])!" :size="14" />
            <span class="sim-final-vs">{{ t("tournament.simulationResults.vs") }}</span>
            <TeamBadge v-if="teamById(f.teamIds[1])" :team="teamById(f.teamIds[1])!" :size="14" />
          </div>
          <div class="sim-final-track">
            <div class="sim-final-fill" :style="{ width: width(f.count) }" />
          </div>
        </div>
        <span class="sim-final-pct">{{ pct(f.count) }}</span>
      </li>
    </ol>
  </AppCard>
</template>

<style scoped>
.sim-finals {
  list-style: none;
  margin: 0;
  padding: 0 var(--sp-4) var(--sp-4);
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.sim-final {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}
.sim-final-rank {
  width: var(--sp-5);
  text-align: center;
  font-size: var(--fs-xs);
  color: var(--text-muted);
}
.sim-final-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
}
.sim-final-teams {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-2);
  font-size: var(--fs-sm);
}
.sim-final-vs {
  font-size: var(--fs-xs);
  color: var(--text-muted);
}
.sim-final-track {
  height: 6px;
  border-radius: var(--radius-pill);
  background: var(--bg);
  overflow: hidden;
}
.sim-final-fill {
  height: 100%;
  border-radius: var(--radius-pill);
  background: var(--accent);
  opacity: 0.85;
}
.sim-final-pct {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--accent);
}
</style>
