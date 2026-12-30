<script setup lang="ts">
import { ref, computed, watch } from "vue"
import { usePlayersStore } from "@/data/players/store"
import { useTeamsStore } from "@/data/teams/store"
import { useSettingsStore } from "@/data/settings/store"
import GeneratePlayersModal from "@/features/players/components/GeneratePlayersModal.vue"
import PlayerFormModal from "@/features/players/components/PlayerFormModal.vue"
import PlayerAvatar from "@/features/players/components/PlayerAvatar.vue"
import PlayersFilterMenu from "@/pages/players/components/PlayersFilterMenu.vue"
import {
  FREE_AGENT,
  PLAYER_POSITIONS,
  type Player,
  type PlayerPosition,
} from "@/domain/types/player"
import { POSITION_COLORS } from "@/features/players/utils/positionColors"
import { NO_TEAM_OPTION } from "@/data/players/constants"
import {
  AppButton,
  AppCard,
  AppChips,
  AppEmptyState,
  AppIcon,
  AppListItem,
  AppMenu,
  AppPagination,
  AppPowerBadge,
  AppSearchInput,
  type AppMenuItem,
} from "@/shared/ui"
import { Pencil, Plus, Sparkles, Trash2, UserRound } from "@lucide/vue"
import { useI18n } from "vue-i18n"
// By file: the market barrel pulls in every bundled sample dataset.
import MarketLink from "@/features/market/components/MarketLink.vue"
import { showConfirm } from "@/shared/composables/useDialog"

const { t } = useI18n()
const store = usePlayersStore()
const teamsStore = useTeamsStore()
const settings = useSettingsStore()

const showAddModal = ref(false)
const showGenerateModal = ref(false)
const editingPlayer = ref<Player | null>(null)
const query = ref("")
const teamFilter = ref("all")
const positionFilter = ref<PlayerPosition | "all">("all")

const positionChips = computed(() => [
  { value: "all" as const, label: t("teams.filter.all") },
  ...PLAYER_POSITIONS.map((p) => ({ value: p, label: t(`players.positions.${p}`) })),
])

type MenuKey = "edit" | "delete"

const menuItems = computed<AppMenuItem<MenuKey>[]>(() => [
  { key: "edit", label: t("common.edit"), icon: Pencil },
  { key: "delete", label: t("common.delete"), icon: Trash2, danger: true },
])

function onMenu(player: Player, key: MenuKey) {
  if (key === "edit") editingPlayer.value = player
  else store.remove(player.id)
}

// The search field updates `query` on every keystroke, but re-filtering and
// re-rendering the whole list on every keystroke is what causes the freeze
// once the squad count gets large — so the actual filter runs off a debounced
// copy instead.
const debouncedQuery = ref("")
let debounceTimer: ReturnType<typeof setTimeout> | undefined
watch(query, (value) => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    debouncedQuery.value = value
  }, 200)
})

const isGrid = computed(() => settings.playersListView === "grid")

const teamsById = computed(() => new Map(teamsStore.teams.map((tm) => [tm.id, tm])))

function teamOf(player: Player) {
  return teamsById.value.get(player.teamId)
}

/** Shirt number, position and team, as far as the player has them. */
function subtitleOf(player: Player) {
  return [
    player.number && `#${player.number}`,
    t(`players.positions.${player.position}`),
    teamOf(player)?.name ?? t("players.freeAgent"),
  ]
    .filter(Boolean)
    .join(" · ")
}

const filtered = computed(() => {
  const q = debouncedQuery.value.trim().toLowerCase()
  let list = store.players.filter((p) => (q ? p.name.toLowerCase().includes(q) : true))
  if (teamFilter.value === NO_TEAM_OPTION) list = list.filter((p) => p.teamId === FREE_AGENT)
  else if (teamFilter.value !== "all") list = list.filter((p) => p.teamId === teamFilter.value)
  else list = [...list]
  if (positionFilter.value !== "all") list = list.filter((p) => p.position === positionFilter.value)

  if (settings.playersSortKey === "name") {
    list.sort((a, b) =>
      settings.playersSortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)
    )
  } else if (settings.playersSortKey === "power") {
    list.sort((a, b) => (settings.playersSortAsc ? a.power - b.power : b.power - a.power))
  }

  return list
})

// Rendering every match at once is what makes 100+ players feel laggy — a
// full card tree per row, animated by TransitionGroup, adds up fast. Only
// one page's worth of cards is ever mounted at a time.
const PAGE_SIZE = 24
const page = ref(1)

watch(filtered, () => {
  page.value = 1
})

const pagedPlayers = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE
  return filtered.value.slice(start, start + PAGE_SIZE)
})

type PageMenuKey = "generate" | "deleteAll"

const pageMenuItems = computed<AppMenuItem<PageMenuKey>[]>(() => [
  {
    key: "generate",
    label: t("players.generate.buttonLabel"),
    icon: Sparkles,
    disabled: !teamsStore.teams.length,
  },
  { key: "deleteAll", label: t("players.deleteAll"), icon: Trash2, danger: true },
])

function onPageMenu(key: PageMenuKey) {
  if (key === "generate") showGenerateModal.value = true
  else void handleDeleteAll()
}

async function handleDeleteAll() {
  if (
    !(await showConfirm(t("players.deleteAllConfirm"), {
      confirmLabel: t("common.delete"),
      dangerous: true,
    }))
  )
    return
  store.removeAll()
}
</script>

<template>
  <div class="page">
    <div class="page-top">
      <h2 class="page-title">
        {{ t("players.title") }}
        <span class="count">{{ store.players.length }}</span>
      </h2>
      <div class="page-top-actions">
        <MarketLink />
        <AppMenu
          v-if="store.players.length"
          :items="pageMenuItems"
          :label="t('tournament.header.more')"
          @select="onPageMenu"
        />
        <AppButton variant="filled" @click="showAddModal = true">
          <AppIcon :icon="Plus" size="xs" />
          {{ t("players.addBtn") }}
        </AppButton>
      </div>
    </div>

    <div v-if="store.players.length" class="search-row">
      <AppSearchInput v-model="query" :placeholder="t('players.searchPlaceholder')" />
      <PlayersFilterMenu
        v-model:team-filter="teamFilter"
        v-model:sort-key="settings.playersSortKey"
        v-model:sort-asc="settings.playersSortAsc"
        v-model:view="settings.playersListView"
        :teams="teamsStore.teams"
      />
    </div>

    <AppChips
      v-if="store.players.length"
      v-model="positionFilter"
      :options="positionChips"
      :label="t('players.form.position')"
      class="position-chips"
    />

    <div v-if="store.players.length" class="t-list">
      <p v-if="!filtered.length" class="empty-text">{{ t("players.noMatch") }}</p>
      <component :is="isGrid ? 'div' : AppCard" v-else>
        <TransitionGroup name="list" tag="div" :class="isGrid ? 't-grid' : 't-list-group'">
          <AppListItem
            v-for="(player, i) in pagedPlayers"
            :key="player.id"
            :layout="isGrid ? 'grid' : 'list'"
            :title="player.name"
            :subtitle="subtitleOf(player)"
            :menu="menuItems"
            :menu-label="t('tournament.header.more')"
            :style="{ '--i': i }"
            @open="$router.push(`/players/${player.id}`)"
            @select="onMenu(player, $event)"
          >
            <template #lead>
              <PlayerAvatar
                :name="player.name"
                :color="teamOf(player)?.color ?? '#999'"
                :number="player.number"
                :image="player.image"
                :face="player.face"
                :size="isGrid ? 32 : 36"
              />
            </template>
            <template #trail>
              <AppPowerBadge :value="player.power" :color="POSITION_COLORS[player.position]" />
            </template>
          </AppListItem>
        </TransitionGroup>
      </component>
      <AppPagination v-model="page" :total-items="filtered.length" :page-size="PAGE_SIZE" />
    </div>

    <AppEmptyState
      v-else-if="!teamsStore.teams.length"
      :icon="UserRound"
      :description="t('players.emptyNoTeams')"
    >
      <template #action>
        <AppButton variant="filled" @click="$router.push('/teams')">
          {{ t("teams.addBtn") }}
        </AppButton>
      </template>
    </AppEmptyState>

    <AppEmptyState
      v-else
      :icon="UserRound"
      :description="t('players.empty', { action: t('players.addBtn') })"
    >
      <template #action>
        <AppButton @click="showGenerateModal = true">
          <AppIcon :icon="Sparkles" size="xs" />
          {{ t("players.generate.buttonLabel") }}
        </AppButton>
      </template>
    </AppEmptyState>

    <PlayerFormModal v-if="showAddModal" @close="showAddModal = false" />
    <PlayerFormModal v-if="editingPlayer" :player="editingPlayer" @close="editingPlayer = null" />
    <GeneratePlayersModal
      v-if="showGenerateModal"
      :team-id="teamFilter !== 'all' && teamFilter !== NO_TEAM_OPTION ? teamFilter : undefined"
      @close="showGenerateModal = false"
    />
  </div>
</template>

<style scoped>
.search-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.search-row :deep(.search-field) {
  flex: 1 1 160px;
  min-width: 0;
}

.search-row :deep(.btn-group) {
  flex-shrink: 0;
}

@media (max-width: 480px) {
  .search-row :deep(.search-field) {
    flex-basis: 100%;
  }
}

.count {
  font-size: var(--fs-base);
  font-weight: 400;
  color: var(--text-muted);
  margin-inline-start: var(--sp-2);
}

.position-chips {
  margin-bottom: var(--sp-3);
}
</style>
