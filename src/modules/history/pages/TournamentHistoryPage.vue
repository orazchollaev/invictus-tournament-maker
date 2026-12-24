<script setup lang="ts">
import { computed, ref } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useTournamentStore } from "@/modules/tournament/store"
import { isLeagueLike } from "@/engine"
import { Trophy, Medal, BarChart3, Table2, Users, Goal, Award } from "@lucide/vue"
import { useI18n } from "vue-i18n"
import {
  AppCard,
  AppEmptyState,
  AppIcon,
  AppPageHeader,
  AppSwipeView,
  AppTab,
  AppTabs,
} from "@/components/ui"
import {
  ChampionsTab,
  AllFinalsTab,
  LeagueSeasonsTab,
  LeagueAllTimeTab,
  StatisticsTab,
  TeamStatsTab,
  PlayersTab,
  AwardsTab,
} from "@/modules/history/components"
import { useTeamsStore } from "@/modules/teams/store"
import { useTournamentHistoryStats } from "../composables/useTournamentHistoryStats"
import { useHistoryPlayerStats } from "../composables/useHistoryPlayerStats"
import { useHistoryTabs, type HistoryTab } from "../composables/useHistoryTabs"
import { useFillViewportHeight } from "@/composables/useFillViewportHeight"

const route = useRoute()
const router = useRouter()
const store = useTournamentStore()
const { t } = useI18n()
const teamsStore = useTeamsStore()

// The router has already decoded it; a second pass threw on a name with a "%" in it.
const name = computed(() => route.params.name as string)

const allSeasons = computed(() =>
  store.tournaments.filter((t) => t.name === name.value).sort((a, b) => a.season - b.season)
)

const completedSeasons = computed(() =>
  allSeasons.value.filter((t) => store.isTournamentFinished(t.id))
)

const first = computed(() => allSeasons.value[0])
const isLeagueSeries = computed(() => !!first.value && isLeagueLike(first.value))

// The tab surface is sized to the rest of the screen, so each panel scrolls
// inside itself instead of growing the page.
const tabSurface = ref<HTMLElement | null>(null)
const { height: tabSurfaceHeight } = useFillViewportHeight(tabSurface)

const { champions, finals, leagueSeasons, allTimeRows, stats, teamStats } =
  useTournamentHistoryStats(completedSeasons)

const { playerRows } = useHistoryPlayerStats(completedSeasons)

const { activeTab, changeTab, visibleTabs } = useHistoryTabs(isLeagueSeries)

const tabValue = computed({
  get: () => activeTab.value,
  set: (v) => changeTab(v as HistoryTab),
})
</script>

<template>
  <div class="page">
    <AppPageHeader
      :title="name"
      :subtitle="`${allSeasons.length} ${t('common.season', allSeasons.length === 1 ? 1 : 2)}`"
      @back="router.push('/history')"
    />

    <AppCard v-if="!completedSeasons.length" padding="md">
      <AppEmptyState :description="t('history.noCompletedSeasons')" />
    </AppCard>

    <template v-else>
      <AppTabs v-model="tabValue">
        <AppTab value="champions">
          <AppIcon :icon="Trophy" />
          {{ t("history.tabs.champions") }}
        </AppTab>
        <AppTab value="finals">
          <AppIcon :icon="Medal" />
          {{ isLeagueSeries ? t("history.tabs.allSeasons") : t("history.tabs.allFinals") }}
        </AppTab>
        <AppTab value="awards">
          <AppIcon :icon="Award" />
          {{ t("awards.title") }}
        </AppTab>
        <AppTab v-if="isLeagueSeries" value="alltime">
          <AppIcon :icon="Table2" />
          {{ t("history.tabs.allTimeTable") }}
        </AppTab>
        <AppTab value="stats">
          <AppIcon :icon="BarChart3" />
          {{ t("history.tabs.statistics") }}
        </AppTab>
        <AppTab value="teams">
          <AppIcon :icon="Users" />
          {{ t("history.tabs.teams") }}
        </AppTab>
        <AppTab value="players">
          <AppIcon :icon="Goal" />
          {{ t("history.tabs.players") }}
        </AppTab>
      </AppTabs>

      <div ref="tabSurface" class="tab-surface" :style="{ height: tabSurfaceHeight }">
        <AppSwipeView v-model="activeTab" :tabs="visibleTabs">
          <template #default="{ tab }">
            <div class="tab-panel">
              <ChampionsTab
                v-if="tab === 'champions'"
                :champions="champions"
                :finals-label="isLeagueSeries ? t('history.table.runnerUp') : undefined"
              />
              <LeagueSeasonsTab
                v-else-if="tab === 'finals' && isLeagueSeries"
                :seasons="leagueSeasons"
              />
              <AllFinalsTab v-else-if="tab === 'finals'" :finals="finals" />
              <AwardsTab
                v-else-if="tab === 'awards'"
                :seasons="completedSeasons"
                :teams="teamsStore.teams"
              />
              <LeagueAllTimeTab v-else-if="tab === 'alltime'" :rows="allTimeRows" />
              <StatisticsTab v-else-if="tab === 'stats'" :stats="stats" />
              <TeamStatsTab v-else-if="tab === 'teams'" :teams="teamStats" />
              <PlayersTab v-else :players="playerRows" />
            </div>
          </template>
        </AppSwipeView>
      </div>
    </template>
  </div>
</template>

<style scoped>
.tab-surface {
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  background: var(--surface);
  overflow: hidden;
}

.tab-panel {
  min-width: 0;
  height: 100%;
  padding: var(--sp-3);
  /* Both axes are named on purpose: a lone overflow-y turns overflow-x into
     auto, and a horizontal scroller here would eat the swipe. */
  overflow-x: hidden;
  overflow-y: auto;
}

@media (max-width: 600px) {
  .tab-surface {
    margin-inline: calc(var(--sp-2) * -1);
    border-inline: none;
    border-radius: 0;
  }

  .tab-panel {
    padding: var(--sp-2);
  }
}
</style>
