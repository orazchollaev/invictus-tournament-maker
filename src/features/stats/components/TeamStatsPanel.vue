<script setup lang="ts">
import { ref, computed, defineAsyncComponent } from "vue"
import { useI18n } from "vue-i18n"
import { useRouter } from "vue-router"
import type { Tournament, League } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import { useTournamentStats, type TeamStat } from "../composables/useTournamentStats"
import { isCustomFormat, isLeagueLike } from "@/domain"
import RankedList from "@/features/teams/components/RankedList.vue"
import { AppChips, AppSelect } from "@/shared/ui"
import { useEngineLabels } from "@/shared/composables/useEngineLabels"

const props = defineProps<{
  tournament: Tournament
  teams: Team[]
}>()

// chart.js is ~150 kB: loaded when a progress chart is first shown, not with the
// tournament page.
const LeagueProgressChart = defineAsyncComponent(() => import("./LeagueProgressChart.vue"))

const { t } = useI18n()

const { topScorers, bestDefense, hasStats } = useTournamentStats(
  () => props.tournament,
  () => props.teams
)

const router = useRouter()

const played = (s: TeamStat) => `${s.played} ${t("playerDetail.apps")}`
/** The rest of the field is in the participants tab, in the same order. */
const TOP = 5
const scorers = computed(() =>
  topScorers.value.slice(0, TOP).map((s) => ({
    key: s.teamId,
    team: s,
    title: s.name,
    value: s.gf,
    sub: `${played(s)} · ${s.ga} ${t("playerDetail.conceded")}`,
  }))
)
const defenders = computed(() =>
  bestDefense.value.slice(0, TOP).map((s) => ({
    key: s.teamId,
    team: s,
    title: s.name,
    value: (s.ga / s.played).toFixed(1),
    sub: `${played(s)} · ${s.ga} ${t("playerDetail.conceded")}`,
  }))
)
const openTeam = (id: string) => router.push(`/teams/${id}`)

const { engineLabel } = useEngineLabels()

const isCustom = computed(() => isCustomFormat(props.tournament))
const isLeague = computed(() => isLeagueLike(props.tournament))
const isGroupBracket = computed(() => props.tournament.format === "group+bracket")
const isMultiTier = computed(() => (props.tournament.tiers?.length ?? 0) > 1)

const activeIdx = ref(0)

function groupToLeague(groupIdx: number, groups = props.tournament.groups): League | undefined {
  const group = groups?.[groupIdx]
  if (!group) return undefined
  const n = group.teamIds.length
  const mpr = Math.max(1, Math.floor(n / 2))
  const matchdays = []
  for (let i = 0; i < group.matches.length; i += mpr) {
    matchdays.push({
      name: t("stats.round", { round: Math.floor(i / mpr) + 1 }),
      matches: group.matches.slice(i, i + mpr),
    })
  }
  return { matchdays, standings: group.standings, legMode: "single" }
}

/**
 * Every table a custom tournament has a progress chart for: one per league or
 * swiss phase, and one per group of each group phase. A knockout has no table,
 * so it contributes nothing.
 */
const customTables = computed<{ label: string; league: League }[]>(() => {
  if (!isCustom.value) return []
  const out: { label: string; league: League }[] = []
  for (const phase of props.tournament.phases ?? []) {
    if (phase.league) out.push({ label: phase.name, league: phase.league })
    phase.groups?.forEach((group, gi) => {
      const league = groupToLeague(gi, phase.groups)
      if (league) out.push({ label: `${phase.name} · ${engineLabel(group.name)}`, league })
    })
  }
  return out
})

const activeLeague = computed<League | undefined>(() => {
  if (isCustom.value) return customTables.value[activeIdx.value]?.league
  if (isLeague.value) {
    if (isMultiTier.value && props.tournament.tiers)
      return props.tournament.tiers[activeIdx.value]?.league
    return props.tournament.league
  }
  if (isGroupBracket.value) return groupToLeague(activeIdx.value)
  return undefined
})

const showChart = computed(() =>
  isCustom.value ? customTables.value.length > 0 : isLeague.value || isGroupBracket.value
)

const tabs = computed(() => {
  if (isCustom.value) return customTables.value.map((c) => c.label)
  if (isLeague.value && isMultiTier.value && props.tournament.tiers)
    return props.tournament.tiers.map((t) => t.name)
  if (isGroupBracket.value && props.tournament.groups)
    return props.tournament.groups.map((g) => g.name)
  return []
})

/** Past this many tables a row of chips is a long scroll; a searchable dropdown finds one faster. */
const MAX_CHIPS = 8

const tierOptions = computed(() =>
  tabs.value.map((label, i) => ({ value: String(i), label: engineLabel(label) }))
)

const chartTitle = computed(() => {
  if (isCustom.value) {
    const name = customTables.value[activeIdx.value]?.label
    return name ? t("stats.standingsProgress", { name }) : t("stats.defaultStandingsProgress")
  }
  if (isLeague.value && isMultiTier.value && props.tournament.tiers) {
    const name = props.tournament.tiers[activeIdx.value]?.name ?? t("stats.league")
    return t("stats.standingsProgress", { name })
  }
  if (isGroupBracket.value && props.tournament.groups) {
    const name = engineLabel(props.tournament.groups[activeIdx.value]?.name) || t("stats.group")
    return t("stats.standingsProgress", { name })
  }
  return t("stats.defaultStandingsProgress")
})
</script>

<template>
  <div v-if="hasStats" class="stats-wrap">
    <template v-if="showChart && activeLeague">
      <AppSelect
        v-if="tabs.length > MAX_CHIPS"
        class="table-select"
        :model-value="String(activeIdx)"
        :options="tierOptions"
        searchable
        @update:model-value="(v) => (activeIdx = Number(v))"
      />
      <AppChips
        v-else-if="tabs.length > 1"
        class="no-swipe"
        :model-value="String(activeIdx)"
        :options="tierOptions"
        @update:model-value="(v) => (activeIdx = Number(v))"
      />

      <LeagueProgressChart
        :key="activeIdx"
        :league="activeLeague"
        :teams="teams"
        :title="chartTitle"
      />
    </template>

    <div class="stats-grid">
      <RankedList
        :items="scorers"
        :label="t('stats.topScorers')"
        :unit="t('playerDetail.goals')"
        @open="openTeam"
      />
      <RankedList
        :items="defenders"
        :label="t('stats.bestDefense')"
        :unit="t('history.stats.goalsPerMatch')"
        @open="openTeam"
      />
    </div>
  </div>
</template>

<style scoped>
.stats-wrap {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.table-select {
  max-width: 320px;
}
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr));
  gap: var(--sp-2);
}
</style>
