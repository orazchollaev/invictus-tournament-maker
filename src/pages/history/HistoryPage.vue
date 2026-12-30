<script setup lang="ts">
import { ref, computed } from "vue"
import { useRouter } from "vue-router"
import { useI18n } from "vue-i18n"
import { ChevronRight, Trophy } from "@lucide/vue"
import { matchProgress } from "@/domain"
import type { Team } from "@/domain/types/team"
import { useSettingsStore } from "@/data/settings/store"
import { useTeamsStore } from "@/data/teams/store"
import { useTournamentStore } from "@/data/tournament/store"
import { useRawTournament } from "@/data/tournament/useRawTournament"
// By file: the market barrel pulls in every bundled sample dataset.
import MarketLink from "@/features/market/components/MarketLink.vue"
import { useTeamLookup } from "@/features/teams/composables/useTeamLookup"
import HistoryFilterMenu from "@/pages/history/components/HistoryFilterMenu.vue"
import HistorySeriesCard from "@/pages/history/components/HistorySeriesCard.vue"
import { buildSeries, type Series } from "@/pages/history/utils/series"
import { AppCard, AppEmptyState, AppIcon, AppListItem, AppSearchInput } from "@/shared/ui"
import { tournamentColorVars } from "@/shared/constants/tournamentColors"

/** Earlier winners shown on a card, each team once. */
const PREVIOUS_SHOWN = 5

const { t } = useI18n()
const router = useRouter()
const store = useTournamentStore()
const teamsStore = useTeamsStore()
const settings = useSettingsStore()
const rawOf = useRawTournament()
const { teamById } = useTeamLookup(() => teamsStore.teams)
const query = ref("")

const series = computed(() =>
  buildSeries(store.tournaments, (tour) => store.isTournamentFinished(tour.id))
)

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  const list = series.value.filter(
    (s) =>
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.champions.some((id) => teamById(id)?.name.toLowerCase().includes(q))
  )

  if (settings.historySortKey === "seasons") {
    list.sort((a, b) => (settings.historySortAsc ? a.seasons - b.seasons : b.seasons - a.seasons))
  } else if (settings.historySortKey === "name" && !settings.historySortAsc) {
    list.sort((a, b) => b.name.localeCompare(a.name))
  } else {
    list.sort((a, b) => a.name.localeCompare(b.name))
  }

  return list
})

const cards = computed(() =>
  filtered.value.flatMap((s) => {
    const champion = teamById(s.champions[0])
    if (!champion) return []
    const previous = [...new Set(s.champions.slice(1))]
      .map(teamById)
      .filter((team): team is Team => !!team)
      .slice(0, PREVIOUS_SHOWN)
    return [{ series: s, champion, previous }]
  })
)
const undecided = computed(() => filtered.value.filter((s) => !teamById(s.champions[0])))

function seasonCount(n: number) {
  return `${n} ${t("common.season", n === 1 ? 1 : 2)}`
}
function progress(s: Series) {
  const { played, total } = matchProgress(rawOf(s.latest))
  return `${played} / ${total}`
}
function open(s: Series) {
  void router.push("/history/" + encodeURIComponent(s.name))
}
</script>

<template>
  <div class="page">
    <div class="page-top">
      <h2 class="page-title">{{ t("history.title") }}</h2>
      <MarketLink />
    </div>

    <AppEmptyState v-if="!series.length" :description="t('history.empty')" />

    <template v-else>
      <div class="search-row">
        <AppSearchInput v-model="query" :placeholder="t('history.search')" />
        <HistoryFilterMenu
          v-model:sort-key="settings.historySortKey"
          v-model:sort-asc="settings.historySortAsc"
        />
      </div>

      <p v-if="!filtered.length" class="empty-text">{{ t("tournaments.noMatch", { query }) }}</p>

      <div v-if="cards.length" class="cards">
        <HistorySeriesCard
          v-for="c in cards"
          :key="c.series.name"
          :name="c.series.name"
          :seasons="seasonCount(c.series.seasons)"
          :champion="c.champion"
          :previous="c.previous"
          :colors="tournamentColorVars(c.series.latest)"
          @click="open(c.series)"
        />
      </div>

      <AppCard v-if="undecided.length" :title="t('history.undecided')">
        <div class="t-list-group">
          <AppListItem
            v-for="s in undecided"
            :key="s.name"
            :title="s.name"
            :subtitle="`${seasonCount(s.seasons)} · ${progress(s)}`"
            @open="open(s)"
          >
            <template #lead>
              <span class="disc" :style="tournamentColorVars(s.latest)">
                <AppIcon :icon="Trophy" size="md" />
              </span>
            </template>
            <template #trail>
              <AppIcon :icon="ChevronRight" size="sm" class="chevron" />
            </template>
          </AppListItem>
        </div>
      </AppCard>
    </template>
  </div>
</template>

<style scoped>
.cards {
  display: grid;
  gap: var(--sp-2);
  margin-bottom: var(--sp-3);
}
@media (min-width: 641px) {
  .cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.disc {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--t-color);
  color: var(--t-accent);
}
.chevron {
  color: var(--text-muted);
}
:dir(rtl) .chevron {
  transform: scaleX(-1);
}
</style>
