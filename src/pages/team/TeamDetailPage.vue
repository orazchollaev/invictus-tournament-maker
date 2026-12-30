<script setup lang="ts">
import { computed, ref } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useI18n } from "vue-i18n"
import { ArrowLeft } from "@lucide/vue"
import { useTeamsStore } from "@/data/teams/store"
import { useTournamentStore } from "@/data/tournament/store"
import { useTeamLookup } from "@/features/teams/composables/useTeamLookup"
import {
  AppButton,
  AppCard,
  AppEmptyState,
  AppIcon,
  AppSwipeView,
  AppTab,
  AppTabs,
} from "@/shared/ui"
import SeasonChart from "@/pages/team/components/SeasonChart.vue"
import TeamCoachCard from "@/pages/team/components/TeamCoachCard.vue"
import TeamFormRow from "@/pages/team/components/TeamFormRow.vue"
import TeamDetailHeader from "@/pages/team/components/TeamDetailHeader.vue"
import TeamMatchList from "@/features/teams/components/TeamMatchList.vue"
import TeamSquadCard from "@/pages/team/components/TeamSquadCard.vue"
import TeamStatsGrid from "@/pages/team/components/TeamStatsGrid.vue"
import TeamTrophyList from "@/pages/team/components/TeamTrophyList.vue"
import { useTeamMatchHistory } from "@/features/teams/composables/useTeamMatchHistory"
import {
  useTeamDetailTabs,
  type SquadDialog,
  type TeamTab,
} from "@/pages/team/composables/useTeamDetailTabs"
import { useCollapseOnScroll } from "@/shared/composables/useCollapseOnScroll"
import { useFillViewportHeight } from "@/shared/composables/useFillViewportHeight"

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const teamsStore = useTeamsStore()
const tournamentStore = useTournamentStore()
const { getTeamName } = useTeamLookup(() => teamsStore.teams)

const teamId = computed(() => route.params.id as string)
const team = computed(() => teamsStore.teams.find((t) => t.id === teamId.value))

const { matches, stats, recentForm, tournamentOptions, seasonStats } = useTeamMatchHistory(
  computed(() => tournamentStore.tournaments),
  teamId
)

const tournamentWins = computed(() =>
  tournamentStore.tournaments.filter((t) => t.winnerId === teamId.value)
)

// The tab surface is sized to the rest of the screen, so each panel scrolls
// inside itself instead of growing the page.
const tabSurface = ref<HTMLElement | null>(null)
const { height: tabSurfaceHeight } = useFillViewportHeight(tabSurface)

const selectedTournamentKey = ref("all")

const filteredMatches = computed(() => {
  if (selectedTournamentKey.value === "all") return matches.value
  const [name, season] = selectedTournamentKey.value.split("|")
  return matches.value.filter(
    (m) => m.tournamentName === name && m.tournamentSeason === Number(season)
  )
})

const { activeTab, changeTab, visibleTabs } = useTeamDetailTabs()
const squadDialog = ref<SquadDialog | null>(null)

const tabValue = computed({
  get: () => activeTab.value,
  set: (v) => changeTab(v as TeamTab),
})

const collapsed = useCollapseOnScroll(tabSurface, () => activeTab.value)
</script>

<template>
  <div class="page">
    <AppCard v-if="!team" padding="md">
      <AppEmptyState :description="t('teams.notFound')">
        <template #action>
          <AppButton @click="router.back()">
            <AppIcon :icon="ArrowLeft" />
            {{ t("common.back") }}
          </AppButton>
        </template>
      </AppEmptyState>
    </AppCard>

    <div v-else class="stack" :style="{ '--rail-color': team.color, gap: 0 }">
      <TeamDetailHeader
        :team="team"
        :collapsed="collapsed"
        :squad="activeTab === 'squad'"
        @add-players="squadDialog = $event"
        @back="router.back()"
        @compare="router.push({ path: '/teams/compare', query: { a: team.id } })"
        @friendly="router.push({ path: '/teams/compare', query: { a: team.id, friendly: '1' } })"
      >
        <template #tabs>
          <AppTabs v-model="tabValue">
            <AppTab value="overview">
              {{ t("teams.detail.tabs.overview") }}
            </AppTab>
            <AppTab value="squad">
              {{ t("players.squadTitle") }}
            </AppTab>
            <AppTab value="matches">
              {{ t("teams.detail.tabs.matches") }}
            </AppTab>
          </AppTabs>
        </template>
      </TeamDetailHeader>

      <div ref="tabSurface" class="tab-surface" :style="{ height: tabSurfaceHeight }">
        <AppSwipeView v-model="activeTab" :tabs="visibleTabs">
          <template #default="{ tab }">
            <div v-if="tab === 'overview'" class="tab-panel">
              <TeamStatsGrid :stats="stats" :titles="tournamentWins.length" />

              <TeamFormRow v-if="matches.length" :form="recentForm" :get-team-name="getTeamName" />

              <AppCard
                v-if="seasonStats.length"
                padding="md"
                :title="t('teams.detail.seasonHistory')"
              >
                <template #actions>
                  <span class="count">
                    {{ seasonStats.length }}
                    {{ seasonStats.length === 1 ? t("common.season", 1) : t("common.season", 2) }}
                  </span>
                </template>
                <SeasonChart :stats="seasonStats" />
              </AppCard>

              <TeamTrophyList v-if="tournamentWins.length" :wins="tournamentWins" />
            </div>

            <div v-else-if="tab === 'squad'" class="tab-panel">
              <TeamSquadCard
                v-model:dialog="squadDialog"
                :team-id="team.id"
                :team-color="team.color"
              />
              <TeamCoachCard :team-id="team.id" />
            </div>

            <div v-else class="tab-panel">
              <AppCard>
                <TeamMatchList
                  v-model:selected="selectedTournamentKey"
                  :matches="filteredMatches"
                  :teams="teamsStore.teams"
                  :tournament-options="tournamentOptions"
                />
              </AppCard>
            </div>
          </template>
        </AppSwipeView>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tab-surface {
  overflow: hidden;
}

.tab-panel {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  min-width: 0;
  height: 100%;
  padding-block: var(--sp-3);
  /* Both axes are named on purpose: a lone overflow-y turns overflow-x into
     auto, and a horizontal scroller here would eat the swipe. */
  overflow-x: hidden;
  overflow-y: auto;
}

/* A column of cards that scrolls: none of them gives way to fit. */
.tab-panel > * {
  flex-shrink: 0;
}

.count {
  font-size: var(--fs-xs);
  font-weight: 400;
  text-transform: none;
  letter-spacing: normal;
  color: var(--text-muted);
}

@media (max-width: 600px) {
  .tab-surface {
    margin-inline: calc(var(--sp-2) * -1);
  }

  .tab-panel {
    padding: var(--sp-2);
    gap: var(--sp-2);
  }
}
</style>
