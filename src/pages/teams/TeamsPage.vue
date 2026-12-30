<script setup lang="ts">
import { ref, computed, watch } from "vue"
import { useRouter } from "vue-router"
import { useTeamsStore } from "@/data/teams/store"
import { deleteTeam } from "@/data/teams/deleteTeam"
import { showAlert } from "@/shared/composables/useDialog"
import { useSettingsStore } from "@/data/settings/store"
import GenerateCoachesModal from "@/pages/teams/components/GenerateCoachesModal.vue"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import TeamFormModal from "@/pages/teams/components/TeamFormModal.vue"
import TeamsFilterMenu from "@/pages/teams/components/TeamsFilterMenu.vue"
import type { Team } from "@/domain/types/team"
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
  AppTile,
  type AppMenuItem,
} from "@/shared/ui"
import {
  ClipboardList,
  Handshake,
  Pencil,
  Plus,
  Store,
  Swords,
  Trash2,
  TrendingUp,
  Users,
} from "@lucide/vue"
import { useI18n } from "vue-i18n"
import { teamColorVars } from "@/shared/constants/tournamentColors"
// By file: the market barrel pulls in every bundled sample dataset.
import MarketLink from "@/features/market/components/MarketLink.vue"

const { t } = useI18n()
const store = useTeamsStore()
const settings = useSettingsStore()
const router = useRouter()

const showAddModal = ref(false)
const showCoachesModal = ref(false)
const editingTeam = ref<Team | null>(null)
const query = ref("")

type MenuKey = "edit" | "compare" | "friendly" | "delete"

const menuItems = computed<AppMenuItem<MenuKey>[]>(() => [
  { key: "edit", label: t("common.edit"), icon: Pencil },
  { key: "compare", label: t("teams.compare.button"), icon: Swords },
  { key: "friendly", label: t("teams.friendly.title"), icon: Handshake },
  { key: "delete", label: t("common.delete"), icon: Trash2, danger: true },
])

function onMenu(team: Team, key: MenuKey) {
  if (key === "edit") editingTeam.value = team
  else if (key === "compare") router.push({ path: "/teams/compare", query: { a: team.id } })
  else if (key === "friendly")
    router.push({ path: "/teams/compare", query: { a: team.id, friendly: "1" } })
  else if (!deleteTeam(team.id)) showAlert(t("teams.deleteInUse"))
}

const pageMenuItems = computed<AppMenuItem[]>(() => [
  { key: "coaches", label: t("coach.generate.buttonLabel"), icon: ClipboardList },
])

const shortcuts = computed(() => [
  { to: "/teams/ranking", label: t("ranking.title"), icon: TrendingUp, color: "#2a7547" },
  { to: "/teams/compare", label: t("teams.compare.button"), icon: Swords, color: "#14213d" },
])

/** Power (1-99) as a five-star rating, in half stars. Cosmetic only. */

const isGrid = computed(() => settings.teamsListView === "grid")

const categoryKey = ref("all")
const categoryValue = ref("all")

// Editing the last team of a category can retire its key from under the filter.
watch(
  () => [store.categoryKeys, store.categoryValues(categoryKey.value)] as const,
  ([keys, values]) => {
    if (categoryKey.value !== "all" && !keys.includes(categoryKey.value)) {
      categoryKey.value = "all"
      categoryValue.value = "all"
    } else if (categoryValue.value !== "all" && !values.includes(categoryValue.value)) {
      categoryValue.value = "all"
    }
  }
)

/** The chips: the values of the category being filtered by, or of the first one. */
const chipKey = computed(() =>
  categoryKey.value === "all" ? store.categoryKeys[0] : categoryKey.value
)
const chips = computed(() =>
  chipKey.value
    ? [
        { value: "all", label: t("teams.filter.all") },
        ...store.categoryValues(chipKey.value).map((v) => ({ value: v, label: v })),
      ]
    : []
)
const chip = computed({
  get: () => (categoryKey.value === "all" ? "all" : categoryValue.value),
  set: (value) => {
    categoryKey.value = value === "all" ? "all" : chipKey.value
    categoryValue.value = value
  },
})

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  let list = q ? store.teams.filter((t) => t.name.toLowerCase().includes(q)) : [...store.teams]

  if (categoryKey.value !== "all") {
    const key = categoryKey.value
    list = list.filter((t) => {
      const v = t.categories?.[key]
      return categoryValue.value === "all" ? v !== undefined : v === categoryValue.value
    })
  }

  if (settings.teamsSortKey === "name") {
    list.sort((a, b) =>
      settings.teamsSortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)
    )
  } else if (settings.teamsSortKey === "power") {
    list.sort((a, b) => (settings.teamsSortAsc ? a.power - b.power : b.power - a.power))
  }

  return list
})

// Mounting every card at once is what makes a long roster feel laggy — only
// one page's worth is ever rendered.
const PAGE_SIZE = 24
const page = ref(1)

watch(filtered, () => {
  page.value = 1
})

const pagedTeams = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE
  return filtered.value.slice(start, start + PAGE_SIZE)
})
</script>

<template>
  <div class="page">
    <div class="page-top">
      <h2 class="page-title">
        {{ t("teams.title") }}
        <span class="count">{{ store.teams.length }}</span>
      </h2>
      <div class="page-top-actions">
        <MarketLink />
        <AppMenu
          v-if="store.teams.length"
          :items="pageMenuItems"
          :label="t('tournament.header.more')"
          @select="showCoachesModal = true"
        />
        <AppButton variant="filled" @click="showAddModal = true">
          <AppIcon :icon="Plus" size="xs" />
          {{ t("teams.addBtn") }}
        </AppButton>
      </div>
    </div>

    <div v-if="store.teams.length" class="search-row">
      <AppSearchInput v-model="query" :placeholder="t('teams.searchPlaceholder')" />
      <TeamsFilterMenu
        v-model:sort-key="settings.teamsSortKey"
        v-model:sort-asc="settings.teamsSortAsc"
        v-model:view="settings.teamsListView"
        v-model:category-key="categoryKey"
        v-model:category-value="categoryValue"
      />
    </div>

    <div v-if="store.teams.length > 1" class="shortcuts">
      <AppTile
        v-for="s in shortcuts"
        :key="s.to"
        :colors="teamColorVars({ color: s.color })"
        @click="router.push(s.to)"
      >
        <AppIcon :icon="s.icon" size="xl" />
        <strong>{{ s.label }}</strong>
      </AppTile>
    </div>

    <AppChips
      v-if="chips.length"
      v-model="chip"
      :options="chips"
      :label="chipKey"
      class="category-chips"
    />

    <div v-if="store.teams.length" class="t-list">
      <p v-if="!filtered.length" class="empty-text">{{ t("teams.noMatch", { query }) }}</p>
      <component :is="isGrid ? 'div' : AppCard" v-else>
        <TransitionGroup name="list" tag="div" :class="isGrid ? 't-grid' : 't-list-group'">
          <AppListItem
            v-for="(team, i) in pagedTeams"
            :key="team.id"
            :layout="isGrid ? 'grid' : 'list'"
            :title="team.name"
            :menu="menuItems"
            :menu-label="t('tournament.header.more')"
            :style="{ '--i': i }"
            @open="router.push(`/teams/${team.id}`)"
            @select="onMenu(team, $event)"
          >
            <template #lead>
              <TeamCrest :team="team" :size="isGrid ? 28 : 36" />
            </template>
            <template v-if="team.abbr" #subtitle>
              <span class="team-abbr">{{ team.abbr }}</span>
            </template>
            <template #trail>
              <AppPowerBadge :value="team.power" :color="team.color" />
            </template>
          </AppListItem>
        </TransitionGroup>
      </component>
      <AppPagination v-model="page" :total-items="filtered.length" :page-size="PAGE_SIZE" />
    </div>

    <AppEmptyState
      v-else
      :icon="Users"
      :description="t('teams.empty', { action: t('teams.addBtn') })"
    >
      <template #action>
        <div class="empty-actions">
          <AppButton variant="filled" @click="showAddModal = true">
            {{ t("teams.addBtn") }}
          </AppButton>
          <AppButton variant="outlined" @click="router.push('/market?tab=offline')">
            <AppIcon :icon="Store" size="xs" />
            {{ t("tournaments.selectDatasetBtn") }}
          </AppButton>
        </div>
      </template>
    </AppEmptyState>

    <TeamFormModal v-if="showAddModal" @close="showAddModal = false" />
    <TeamFormModal v-if="editingTeam" :team="editingTeam" @close="editingTeam = null" />
    <GenerateCoachesModal v-if="showCoachesModal" @close="showCoachesModal = false" />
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

.empty-actions {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  flex-wrap: wrap;
  justify-content: center;
}

.team-abbr {
  font-family: var(--font-mono);
  font-weight: 600;
  letter-spacing: 0.04em;
}

.shortcuts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--sp-2);
  margin-bottom: var(--sp-3);
}
.shortcuts strong {
  font-size: var(--fs-md);
  font-weight: 700;
  line-height: 1.25;
}
.category-chips {
  margin-bottom: var(--sp-3);
}
</style>
