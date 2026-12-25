<script setup lang="ts">
/**
 * Every team by Elo rating, replayed from all the tournaments in the app.
 * The switch at the top is the app-wide "dynamic power" setting, here as well
 * as under Settings → Simulation so the ranking and what it drives sit together.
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
import RankingRow from "@/pages/ranking/components/RankingRow.vue"

const router = useRouter()
const { t } = useI18n()
const teamsStore = useTeamsStore()
const settings = useSettingsStore()
const ranking = useRankingStore()

const PAGE_SIZE = 50
const page = ref(1)
const query = ref("")

const rows = computed(() => {
  const names = new Map(teamsStore.teams.map((tm) => [tm.id, tm.name.toLowerCase()]))
  const q = query.value.trim().toLowerCase()
  return ranking.ranked
    .map((row, i) => ({ row, rank: i + 1 }))
    .filter(({ row }) => !q || names.get(row.teamId)?.includes(q))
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
      @back="router.back()"
    />

    <AppCard padding="md">
      <AppToggleRow
        v-model="settings.dynamicPower"
        :label="t('ranking.dynamicPower')"
        :hint="t('ranking.dynamicPowerHint')"
      />
    </AppCard>

    <AppCard v-if="!teamsStore.teams.length" padding="md">
      <AppEmptyState :icon="TrendingUp" :description="t('ranking.empty')" />
    </AppCard>

    <template v-else>
      <AppSearchInput
        v-if="teamsStore.teams.length > 10"
        v-model="query"
        :placeholder="t('teams.searchPlaceholder')"
        @update:model-value="page = 1"
      />
      <AppCard>
        <RankingRow
          v-for="{ row, rank } in paged"
          :key="row.teamId"
          :row="row"
          :rank="rank"
          :teams="teamsStore.teams"
        />
        <p v-if="!rows.length" class="rk-none">{{ t("teams.noMatch", { query }) }}</p>
      </AppCard>
      <AppPagination v-model="page" :total-items="rows.length" :page-size="PAGE_SIZE" />
    </template>
  </div>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.rk-none {
  margin: 0;
  padding: var(--sp-3);
  color: var(--text-muted);
  font-size: var(--fs-sm);
}
</style>
