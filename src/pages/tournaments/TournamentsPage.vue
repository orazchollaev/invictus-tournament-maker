<script setup lang="ts">
import { ref, computed, watch } from "vue"
import { useRouter } from "vue-router"
import { useTeamsStore } from "@/data/teams/store"
import { useTournamentStore } from "@/data/tournament/store"
import { useSettingsStore } from "@/data/settings/store"
import type { Tournament } from "@/domain/types/tournament"
import { groupSeasons } from "@/domain"
import TournamentCard from "@/pages/tournaments/components/TournamentCard.vue"
import TournamentsFilterMenu from "@/pages/tournaments/components/TournamentsFilterMenu.vue"
import {
  AppButton,
  AppEmptyState,
  AppIcon,
  AppPagination,
  AppSearchInput,
  type AppMenuItem,
} from "@/shared/ui"
import { Plus, Settings, Store, Trash2, Trophy } from "@lucide/vue"
import { showConfirm } from "@/shared/composables/useDialog"
import { useI18n } from "vue-i18n"
// By file: the market barrel pulls in every bundled sample dataset.
import MarketLink from "@/features/market/components/MarketLink.vue"

/** A tournament cannot be created with fewer teams than this. */
const MIN_TEAMS = 2

const { t } = useI18n()
const router = useRouter()
const teamsStore = useTeamsStore()
const store = useTournamentStore()
const settings = useSettingsStore()

const isGrid = computed(() => settings.tournamentListView === "grid")
const hasEnoughTeams = computed(() => teamsStore.teams.length >= MIN_TEAMS)

const query = ref("")

/** One entry per tournament: its seasons, newest first. The newest one stands for it. */
const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  const list = groupSeasons(
    q ? store.tournaments.filter((tn) => tn.name.toLowerCase().includes(q)) : store.tournaments
  )
  const direction = settings.tournamentsSortAsc ? 1 : -1

  if (settings.tournamentsSortKey === "name") {
    list.sort(([a], [b]) => direction * a.name.localeCompare(b.name))
  } else if (settings.tournamentsSortKey === "season") {
    list.sort(([a], [b]) => direction * (a.season - b.season))
  } else {
    list.sort(([a], [b]) => b.createdAt - a.createdAt)
  }

  return list
})

// Mounting every card at once is what makes a long tournament list feel
// laggy — only one page's worth is ever rendered.
const PAGE_SIZE = 24
const page = ref(1)

watch(filtered, () => {
  page.value = 1
})

const pagedTournaments = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE
  return filtered.value.slice(start, start + PAGE_SIZE)
})

function seasonCount(n: number) {
  return `${n} ${t("common.season", n === 1 ? 1 : 2)}`
}

type MenuKey = "settings" | "delete"

const menuItems = computed<AppMenuItem<MenuKey>[]>(() => [
  { key: "settings", label: t("tournament.settings"), icon: Settings },
  { key: "delete", label: t("common.delete"), icon: Trash2, danger: true },
])

async function onMenu(seasons: Tournament[], key: MenuKey) {
  const [{ id, name }] = seasons
  if (key === "settings") {
    void router.push(`/tournaments/${id}/settings`)
    return
  }
  // Every season goes with it, so the question says how many.
  if (
    await showConfirm(
      `${name} · ${seasonCount(seasons.length)}\n${t("tournaments.deleteConfirm")}`,
      { confirmLabel: t("tournaments.deleteLabel"), dangerous: true }
    )
  )
    seasons.forEach((tour) => store.remove(tour.id))
}
</script>

<template>
  <div class="page">
    <div class="page-top">
      <h2 class="page-title">{{ t("tournaments.title") }}</h2>
      <div class="page-top-actions">
        <MarketLink />
        <AppButton
          variant="filled"
          :disabled="!hasEnoughTeams"
          :title="hasEnoughTeams ? '' : t('tournaments.needTeamsTitle')"
          @click="router.push('/tournaments/new')"
        >
          <AppIcon :icon="Plus" size="xs" />
          {{ t("tournaments.newBtn") }}
        </AppButton>
      </div>
    </div>

    <div v-if="!hasEnoughTeams" class="notice">{{ t("tournaments.needTeamsNotice") }}</div>

    <div v-if="store.tournaments.length" class="search-row">
      <AppSearchInput v-model="query" :placeholder="t('tournaments.searchPlaceholder')" />
      <TournamentsFilterMenu
        v-model:sort-key="settings.tournamentsSortKey"
        v-model:sort-asc="settings.tournamentsSortAsc"
        v-model:view="settings.tournamentListView"
      />
    </div>

    <div v-if="store.tournaments.length" class="t-list">
      <p v-if="!filtered.length" class="empty-text">{{ t("tournaments.noMatch", { query }) }}</p>
      <TransitionGroup name="list" tag="div" :class="isGrid ? 't-grid' : 't-list-inner'">
        <TournamentCard
          v-for="(seasons, i) in pagedTournaments"
          :key="seasons[0].name"
          :tour="seasons[0]"
          :title="seasons[0].name"
          :lead="seasonCount(seasons.length)"
          :compact="isGrid"
          :menu="menuItems"
          :style="{ '--i': i }"
          @open="router.push('/tournaments/series/' + encodeURIComponent(seasons[0].name))"
          @select="onMenu(seasons, $event)"
        />
      </TransitionGroup>
      <AppPagination v-model="page" :total-items="filtered.length" :page-size="PAGE_SIZE" />
    </div>

    <AppEmptyState
      v-else-if="hasEnoughTeams"
      :icon="Trophy"
      :description="t('tournaments.empty', { action: t('tournaments.newBtn') })"
    >
      <template #action>
        <div class="empty-actions">
          <AppButton variant="filled" @click="router.push('/tournaments/new')">
            {{ t("tournaments.newBtn") }}
          </AppButton>
          <AppButton variant="outlined" @click="router.push('/market?tab=offline')">
            <AppIcon :icon="Store" size="xs" />
            {{ t("tournaments.selectDatasetBtn") }}
          </AppButton>
        </div>
      </template>
    </AppEmptyState>

    <AppEmptyState v-else-if="!store.tournaments.length" :icon="Trophy">
      <template #action>
        <AppButton variant="outlined" @click="router.push('/market?tab=offline')">
          <AppIcon :icon="Store" size="xs" />
          {{ t("tournaments.selectDatasetBtn") }}
        </AppButton>
      </template>
    </AppEmptyState>
  </div>
</template>

<style scoped>
.empty-actions {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  flex-wrap: wrap;
  justify-content: center;
}
</style>
