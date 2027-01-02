<script setup lang="ts">
/**
 * The picks themselves: tap teams in order to call each table, then narrow
 * down who reaches the last rounds and who lifts the trophy. Each round's
 * choices come from the round before once that one is full.
 */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { Check } from "@lucide/vue"
import { AppCard, AppIcon } from "@/shared/ui"
import { teamColorVars } from "@/shared/constants/tournamentColors"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import type { Team } from "@/domain/types/team"
import type { PredictionPicks, Tournament } from "@/domain/types/tournament"
import { reachCount, reachedRound, tableDone, type PredictionShape } from "@/domain"
import { useEngineLabels } from "@/shared/composables/useEngineLabels"

const props = defineProps<{
  tournament: Tournament
  shape: PredictionShape
  picks: PredictionPicks
  teams: Team[]
  locked: boolean
}>()

const emit = defineEmits<{ "update:picks": [picks: PredictionPicks] }>()

const { t } = useI18n()
const { engineLabel } = useEngineLabels()

const teamById = (id: string) => props.teams.find((x) => x.id === id) ?? { name: id, color: "" }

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
  return props.tournament.teamIds
}

const championPool = computed(() => {
  if (props.shape.reach.includes(0) && reachPicks(0).length === 2) return reachPicks(0)
  return props.tournament.teamIds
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
  // The card's own counter already says how many.
  return t(`predictions.reach.${d}`, { n: reachCount(props.shape, d) }).replace(
    /\s*[(（]\d+[)）]/,
    ""
  )
}

/** Once locked there is nothing to choose, so a round nobody was called for has nothing to show. */
const reachRounds = computed(() =>
  [...props.shape.reach].reverse().filter((d) => !props.locked || reachPicks(d).length)
)

const reached = computed(
  () => new Map(props.shape.reach.map((d) => [d, reachedRound(props.tournament, d)]))
)
const finalTables = computed(
  () => new Map(props.shape.tables.map((x) => [x.key, tableDone(props.tournament, x.key)]))
)

/** How a pick turned out; nothing until that part of the tournament is decided. */
type Verdict = "hit" | "miss" | undefined
const verdict = (decided: boolean, right: boolean): Verdict =>
  decided ? (right ? "hit" : "miss") : undefined

function reachVerdict(d: number, id: string): Verdict {
  const teams = reached.value.get(d)
  return verdict(!!teams && reachPicks(d).includes(id), !!teams?.has(id))
}
function tableVerdict(key: string, id: string): Verdict {
  const final = finalTables.value.get(key)
  const place = tableOrder(key).indexOf(id)
  return verdict(!!final && place >= 0, final?.[place] === id)
}
const championVerdict = computed(() => {
  const { winnerId } = props.tournament
  return verdict(!!winnerId, winnerId === props.picks.champion)
})
</script>

<template>
  <div class="grid">
    <div
      v-if="locked && picks.champion"
      class="champion"
      :class="championVerdict"
      :style="teamColorVars(teamById(picks.champion))"
    >
      <TeamCrest :team="teamById(picks.champion)" :size="56" />
      <span class="champion-name">
        <small>{{ t("tournament.champion") }}</small>
        <strong>{{ teamById(picks.champion).name }}</strong>
      </span>
      <AppIcon v-if="championVerdict === 'hit'" :icon="Check" size="lg" />
    </div>
    <AppCard v-else-if="!locked" :title="t('tournament.champion')">
      <template #actions>
        <span class="count">{{ picks.champion ? 1 : 0 }}/1</span>
      </template>
      <div class="picks">
        <button
          v-for="id in championPool"
          :key="id"
          type="button"
          class="pick"
          :aria-pressed="picks.champion === id"
          @click="pickChampion(id)"
        >
          <TeamCrest :team="teamById(id)" :size="30" />
          {{ teamById(id).name }}
        </button>
      </div>
    </AppCard>

    <AppCard v-for="d in reachRounds" :key="`r${d}`" :title="reachLabel(d)">
      <template #actions>
        <span class="count">{{ reachPicks(d).length }}/{{ reachCount(shape, d) }}</span>
      </template>
      <div class="picks">
        <button
          v-for="id in locked ? reachPicks(d) : reachPool(d)"
          :key="id"
          type="button"
          class="pick"
          :class="reachVerdict(d, id)"
          :aria-pressed="reachPicks(d).includes(id)"
          :disabled="
            locked || (!reachPicks(d).includes(id) && reachPicks(d).length >= reachCount(shape, d))
          "
          @click="toggleReach(d, id)"
        >
          <TeamCrest :team="teamById(id)" :size="30" />
          <span class="name">{{ teamById(id).name }}</span>
          <AppIcon v-if="reachVerdict(d, id) === 'hit'" :icon="Check" size="sm" />
        </button>
      </div>
    </AppCard>

    <AppCard v-for="table in shape.tables" :key="table.key" :title="tableLabel(table.name)">
      <template #actions>
        <span class="count">{{ tableOrder(table.key).length }}/{{ table.teamIds.length }}</span>
      </template>
      <div class="picks">
        <button
          v-for="id in [
            ...tableOrder(table.key),
            ...table.teamIds.filter((x) => !tableOrder(table.key).includes(x)),
          ]"
          :key="id"
          type="button"
          class="pick"
          :class="tableVerdict(table.key, id)"
          :aria-pressed="tableOrder(table.key).includes(id)"
          :disabled="locked"
          @click="toggleTable(table.key, id)"
        >
          <TeamCrest :team="teamById(id)" :size="30" />
          <template v-if="tableOrder(table.key).includes(id)">
            {{ tableOrder(table.key).indexOf(id) + 1 }}.
          </template>
          <span class="name">{{ teamById(id).name }}</span>
          <AppIcon v-if="tableVerdict(table.key, id) === 'hit'" :icon="Check" size="sm" />
        </button>
      </div>
    </AppCard>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(340px, 100%), 1fr));
  align-items: start;
  gap: var(--sp-2);
}
.count {
  font-size: var(--fs-sm);
  font-variant-numeric: tabular-nums;
  color: var(--text-muted);
}
.picks {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2);
  padding: var(--sp-1) var(--card-x) var(--sp-4);
}
.pick,
.pick:hover {
  gap: var(--sp-2);
  max-width: 100%;
  min-height: 42px;
  padding: var(--sp-1) 14px var(--sp-1) var(--sp-1-5);
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--fill-1);
  box-shadow: none;
  color: var(--text);
  font-size: var(--fs-base);
  text-align: start;
}
:dir(rtl) .pick {
  padding: var(--sp-1) var(--sp-1-5) var(--sp-1) 14px;
}
.pick[aria-pressed="true"] {
  background: var(--t-color);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text) 18%, transparent);
  color: var(--t-ink);
}
.pick.hit[aria-pressed="true"] {
  background: color-mix(in srgb, var(--success) 78%, var(--text));
  box-shadow: none;
  color: var(--on-accent);
}
.pick.miss[aria-pressed="true"] {
  background: var(--fill-1);
  box-shadow: none;
  color: var(--text-muted);
}
.miss .name,
.champion.miss strong {
  text-decoration: line-through;
}
.champion {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  padding: var(--sp-4);
  border-radius: var(--radius-lg);
  --crest-ring: var(--t-ink);
  background: var(--t-color);
  color: var(--t-ink);
}
.champion-name {
  display: grid;
  flex: 1;
  min-width: 0;
}
.champion strong {
  overflow: hidden;
  font-size: var(--fs-xl);
  letter-spacing: -0.02em;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pick:disabled {
  cursor: default;
}
.pick[aria-pressed="true"]:disabled {
  opacity: 1;
}
.pick:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}
</style>
