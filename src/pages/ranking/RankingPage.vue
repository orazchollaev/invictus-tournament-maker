<script setup lang="ts">
/**
 * Every team by Elo rating, replayed from all the tournaments in the app: the
 * top three on a podium, the rest in a list. The switch at the bottom is the
 * app-wide "dynamic power" setting, here as well as under Settings → Simulation
 * so the ranking and what it drives sit together.
 */
import { computed, ref } from "vue"
import { useRouter } from "vue-router"
import { useI18n } from "vue-i18n"
import { TrendingUp } from "@lucide/vue"
import {
  AppCard,
  AppEmptyState,
  AppPageHeader,
  AppPagination,
  AppSearchInput,
  AppToggleRow,
} from "@/shared/ui"
import { useTeamsStore } from "@/data/teams/store"
import { useSettingsStore } from "@/data/settings/store"
import { useRankingStore } from "@/data/ranking/store"
import RankingPodium from "@/pages/ranking/components/RankingPodium.vue"
import RankingRow from "@/pages/ranking/components/RankingRow.vue"
import { teamColorVars } from "@/shared/constants/tournamentColors"

const router = useRouter()
const { t } = useI18n()
const teamsStore = useTeamsStore()
const settings = useSettingsStore()
const ranking = useRankingStore()

const HEADER_COLORS = teamColorVars({ color: "#2a7547" })
const PODIUM = 3
const PAGE_SIZE = 50
const page = ref(1)
const query = ref("")

const ranked = computed(() => {
  const byId = new Map(teamsStore.teams.map((tm) => [tm.id, tm]))
  return ranking.ranked.flatMap((row, i) => {
    const team = byId.get(row.teamId)
    return team ? [{ row, team, rank: i + 1 }] : []
  })
})

const hasPodium = computed(() => !query.value.trim() && ranked.value.length >= PODIUM)
/** Everything the podium does not show; a search looks through all of them. */
const rows = computed(() => {
  if (hasPodium.value) return ranked.value.slice(PODIUM)
  const q = query.value.trim().toLowerCase()
  return ranked.value.filter(({ team }) => team.name.toLowerCase().includes(q))
})

const paged = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE
  return rows.value.slice(start, start + PAGE_SIZE)
})
</script>

<template>
  <div class="page">
    <AppPageHeader
      :title="t('ranking.title')"
      :subtitle="t('ranking.subtitle')"
      :colors="HEADER_COLORS"
      class="rk-header"
      @back="router.back()"
    />

    <AppCard v-if="!teamsStore.teams.length" padding="md">
      <AppEmptyState :icon="TrendingUp" :description="t('ranking.empty')" />
    </AppCard>

    <div v-else class="stack">
      <RankingPodium
        v-if="hasPodium && page === 1"
        :top="ranked.slice(0, PODIUM)"
        :teams="teamsStore.teams"
      />
      <AppSearchInput
        v-if="teamsStore.teams.length > 10"
        v-model="query"
        :placeholder="t('teams.searchPlaceholder')"
        @update:model-value="page = 1"
      />
      <AppCard v-if="rows.length || query">
        <RankingRow
          v-for="{ row, team, rank } in paged"
          :key="row.teamId"
          :row="row"
          :rank="rank"
          :team="team"
          :teams="teamsStore.teams"
        />
        <p v-if="!rows.length" class="rk-none">{{ t("teams.noMatch", { query }) }}</p>
      </AppCard>
      <AppPagination v-model="page" :total-items="rows.length" :page-size="PAGE_SIZE" />

      <AppCard padding="md">
        <AppToggleRow
          v-model="settings.dynamicPower"
          :label="t('ranking.dynamicPower')"
          :hint="t('ranking.dynamicPowerHint')"
        />
      </AppCard>
    </div>
  </div>
</template>

<style scoped>
/* A sentence, not a tag line: it may wrap. */
.rk-header :deep(.page-header-subtitle) {
  white-space: normal;
}
.rk-none {
  margin: 0;
  padding: var(--sp-3);
  color: var(--text-muted);
  font-size: var(--fs-sm);
}
</style>
