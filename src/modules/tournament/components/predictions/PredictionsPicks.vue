<script setup lang="ts">
/**
 * The picks themselves: tap teams in order to call each table, then narrow
 * down who reaches the last rounds and who lifts the trophy. Each round's
 * choices come from the round before once that one is full.
 */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { Trophy } from "@lucide/vue"
import { AppIcon } from "@/components/ui"
import { TeamBadge } from "@/modules/teams/components"
import type { Team } from "@/modules/teams/types"
import type { PredictionPicks } from "@/modules/tournament/types"
import { reachCount, type PredictionShape } from "@/engine"
import { useEngineLabels } from "@/composables/useEngineLabels"

const props = defineProps<{
  shape: PredictionShape
  picks: PredictionPicks
  teams: Team[]
  allTeamIds: string[]
  locked: boolean
}>()

const emit = defineEmits<{ "update:picks": [picks: PredictionPicks] }>()

const { t } = useI18n()
const { engineLabel } = useEngineLabels()

const teamById = (id: string) => props.teams.find((x) => x.id === id)

function tableLabel(name: string) {
  return name === "league" ? t("tournament.tabs.league") : engineLabel(name)
}

function tableOrder(key: string): string[] {
  return props.picks.tables?.[key] ?? []
}

/** Tap to add the next place; tap a placed team to take it and everyone below it back off. */
function toggleTable(key: string, teamId: string) {
  if (props.locked) return
  const order = tableOrder(key)
  const at = order.indexOf(teamId)
  const next = at >= 0 ? order.slice(0, at) : [...order, teamId]
  emit("update:picks", { ...props.picks, tables: { ...props.picks.tables, [key]: next } })
}

function reachPicks(d: number): string[] {
  return props.picks.reach?.[d] ?? []
}

/** Round `d`'s choices: the round before it once that one is full, otherwise everyone. */
function reachPool(d: number): string[] {
  const outer = d + 1
  if (props.shape.reach.includes(outer)) {
    const prev = reachPicks(outer)
    if (prev.length === reachCount(props.shape, outer)) return prev
  }
  return props.allTeamIds
}

const championPool = computed(() => {
  if (props.shape.reach.includes(0) && reachPicks(0).length === 2) return reachPicks(0)
  return props.allTeamIds
})

function toggleReach(d: number, teamId: string) {
  if (props.locked) return
  const current = reachPicks(d)
  let next: string[]
  if (current.includes(teamId)) next = current.filter((id) => id !== teamId)
  else if (current.length < reachCount(props.shape, d)) next = [...current, teamId]
  else return
  // Taking a team out of a round takes it out of every later round and the title.
  const reach: Record<string, string[]> = { ...props.picks.reach, [d]: next }
  let champion = props.picks.champion
  if (!next.includes(teamId)) {
    for (let inner = d - 1; inner >= 0; inner--) {
      reach[inner] = (reach[inner] ?? []).filter((id) => id !== teamId)
    }
    if (champion === teamId) champion = undefined
  }
  emit("update:picks", { ...props.picks, reach, champion })
}

function pickChampion(teamId: string) {
  if (props.locked) return
  emit("update:picks", {
    ...props.picks,
    champion: props.picks.champion === teamId ? undefined : teamId,
  })
}

function reachLabel(d: number) {
  return t(`predictions.reach.${d}`, { n: reachCount(props.shape, d) })
}
</script>

<template>
  <div class="pp">
    <section v-for="table in shape.tables" :key="table.key" class="pp-section">
      <h3 class="pp-title">
        {{ tableLabel(table.name) }}
        <span class="pp-count">{{ tableOrder(table.key).length }}/{{ table.teamIds.length }}</span>
      </h3>
      <div class="pp-chips">
        <button
          v-for="id in [
            ...tableOrder(table.key),
            ...table.teamIds.filter((x) => !tableOrder(table.key).includes(x)),
          ]"
          :key="id"
          type="button"
          class="pp-chip"
          :class="{ 'pp-chip--on': tableOrder(table.key).includes(id) }"
          :disabled="locked"
          @click="toggleTable(table.key, id)"
        >
          <span v-if="tableOrder(table.key).includes(id)" class="pp-place">
            {{ tableOrder(table.key).indexOf(id) + 1 }}
          </span>
          <TeamBadge :team="teamById(id)" :size="14" />
        </button>
      </div>
    </section>

    <section v-for="d in shape.reach" :key="`r${d}`" class="pp-section">
      <h3 class="pp-title">
        {{ reachLabel(d) }}
        <span class="pp-count">{{ reachPicks(d).length }}/{{ reachCount(shape, d) }}</span>
      </h3>
      <div class="pp-chips">
        <button
          v-for="id in reachPool(d)"
          :key="id"
          type="button"
          class="pp-chip"
          :class="{ 'pp-chip--on': reachPicks(d).includes(id) }"
          :disabled="
            locked || (!reachPicks(d).includes(id) && reachPicks(d).length >= reachCount(shape, d))
          "
          @click="toggleReach(d, id)"
        >
          <TeamBadge :team="teamById(id)" :size="14" />
        </button>
      </div>
    </section>

    <section class="pp-section">
      <h3 class="pp-title">
        <AppIcon :icon="Trophy" size="sm" />
        {{ t("tournament.champion") }}
      </h3>
      <div class="pp-chips">
        <button
          v-for="id in championPool"
          :key="id"
          type="button"
          class="pp-chip"
          :class="{ 'pp-chip--on': picks.champion === id }"
          :disabled="locked"
          @click="pickChampion(id)"
        >
          <TeamBadge :team="teamById(id)" :size="14" />
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.pp {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}
.pp-section {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.pp-title {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  margin: 0;
  font-size: var(--fs-xs);
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
}
.pp-count {
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.pp-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.pp-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-pill);
  background: var(--surface);
  color: inherit;
  font: inherit;
  font-size: var(--fs-sm);
  cursor: pointer;
}
.pp-chip--on {
  border-color: var(--accent);
  background: var(--accent-subtle);
  font-weight: 600;
}
.pp-chip:disabled {
  cursor: default;
}
.pp-chip:disabled:not(.pp-chip--on) {
  opacity: 0.5;
}
.pp-place {
  min-width: 16px;
  font-weight: 800;
  color: var(--accent);
  font-variant-numeric: tabular-nums;
}
</style>
