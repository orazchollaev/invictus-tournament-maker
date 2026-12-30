<script setup lang="ts">
/**
 * The datasets bundled with the app: the market's offline half. They ship
 * inside the build, so this works with no network and on every platform,
 * including those where the online market is not available.
 */
import { computed, nextTick, ref } from "vue"
import { useI18n } from "vue-i18n"
import { ChevronRight } from "@lucide/vue"
import { AppButton, AppChips, AppEmptyState, AppIcon, AppSearchInput } from "@/shared/ui"
import { useSampleDatasets } from "../composables/useSampleDatasets"
import { SAMPLE_DATASETS, type SampleDataset } from "../utils/sampleDatasets"
import FlagCircle from "@/features/teams/components/FlagCircle.vue"
import { PLAYER_PACKS, type PlayerPack } from "../utils/playerPacks"
import PlayerAvatar from "@/features/players/components/PlayerAvatar.vue"
import MarketTile from "./MarketTile.vue"

const { t } = useI18n()
const { loadDataset, loadPlayerPack } = useSampleDatasets()

/** Crests on a tile, so a set reads at a glance before its name does. Matches the
 *  preview size in scripts/vite-dataset-summary.ts. */
const PREVIEW_CRESTS = 3

/** Tiles a category shows on the "All" view before "See all" takes over. */
const PREVIEW_ROWS = 4

// Exact labels, not a substring match — a non-UEFA competition can still have
// "Champions League" in its name (e.g. the AFC one) without belonging here.
const UEFA_LABELS = new Set([
  "2026/27 Champions League",
  "2026/27 Europa League",
  "2026/27 Conference League",
])
const isUefaCompetition = (label: string) => UEFA_LABELS.has(label)

const groups = computed(() => {
  const current = SAMPLE_DATASETS.filter((ds) => !ds.category)
  const uefa = current.filter((ds) => isUefaCompetition(ds.label))
  const leagues = SAMPLE_DATASETS.filter((ds) => ds.category === "league")
  const clubs = current.filter((ds) => ds.type === "club" && !isUefaCompetition(ds.label))
  const countries = current.filter((ds) => ds.type === "country")
  const classics = SAMPLE_DATASETS.filter((ds) => ds.category === "classic")
  const rankings = SAMPLE_DATASETS.filter((ds) => ds.category === "ranking")
  return [
    { key: "uefa", title: t("settings.sampleData.uefa"), items: uefa },
    { key: "leagues", title: t("settings.sampleData.leagues"), items: leagues },
    { key: "clubs", title: t("settings.sampleData.clubs"), items: clubs },
    { key: "rankings", title: t("settings.sampleData.topClubs"), items: rankings },
    { key: "countries", title: t("settings.sampleData.countries"), items: countries },
    { key: "classics", title: t("settings.sampleData.classics"), items: classics },
  ].filter((g) => g.items.length)
})

// The full list runs very long on a phone — a category chip narrows it to one
// section, and the search matches a dataset's name, description or any team in it.
const activeGroup = ref("all")
const query = ref("")

const filters = computed(() => [
  { value: "all", label: t("settings.sampleData.all") },
  { value: "packs", label: t("settings.sampleData.playerPacks") },
  ...groups.value.map((g) => ({ value: g.key, label: g.title })),
])

// On the unfiltered "All" view each category shows only a few tiles, so the page
// is a short overview instead of 60+ tiles. Picking a chip, tapping "See all" or
// typing a search switches to the full list.
const browsing = computed(() => activeGroup.value === "all" && !query.value.trim())

const toolbar = ref<HTMLElement>()

// "See all" sits halfway down the page; jump back to the toolbar so the list
// starts on screen and the now-active chip is visible.
async function showGroup(key: string) {
  activeGroup.value = key
  await nextTick()
  // Centre the chip first: a second scrollIntoView would cancel a smooth one.
  toolbar.value?.querySelector("[aria-pressed='true']")?.scrollIntoView({
    block: "nearest",
    inline: "center",
  })
  toolbar.value?.scrollIntoView({ block: "start", behavior: "smooth" })
}

const visibleGroups = computed(() => {
  const q = query.value.trim().toLocaleLowerCase()
  const matches = (ds: SampleDataset) =>
    !q ||
    ds.label.toLocaleLowerCase().includes(q) ||
    ds.description.toLocaleLowerCase().includes(q) ||
    ds.teamNames.some((name) => name.toLocaleLowerCase().includes(q))
  return groups.value
    .filter((g) => activeGroup.value === "all" || g.key === activeGroup.value)
    .map((g) => ({ ...g, items: g.items.filter(matches) }))
    .filter((g) => g.items.length)
})

// Player packs bring players without teams, so they sit apart from the
// datasets above and the search looks through player names instead of teams.
const visiblePacks = computed(() => {
  if (activeGroup.value !== "all" && activeGroup.value !== "packs") return []
  const q = query.value.trim().toLocaleLowerCase()
  return PLAYER_PACKS.filter(
    (pack) =>
      !q ||
      pack.label.toLocaleLowerCase().includes(q) ||
      pack.description.toLocaleLowerCase().includes(q) ||
      pack.players.some((p) => p.name.toLocaleLowerCase().includes(q))
  )
})

// A pack has no crests, so its tile shows its three biggest names
// instead, stacked the same way a dataset stacks its first three crests.
const PACK_COLORS = ["var(--accent)", "var(--gold)", "var(--success)"]
function starsOf(pack: PlayerPack) {
  return [...pack.players].sort((a, b) => b.power - a.power).slice(0, PREVIEW_CRESTS)
}

function rowsOf(group: { items: SampleDataset[] }) {
  return browsing.value ? group.items.slice(0, PREVIEW_ROWS) : group.items
}

function metaOf(ds: SampleDataset) {
  const teams = t("common.teams", { n: ds.teamCount })
  return ds.hasSquads ? `${teams} · ${t("settings.sampleData.withSquads")}` : teams
}
</script>

<template>
  <div class="builtin">
    <div ref="toolbar" class="dataset-toolbar">
      <AppSearchInput v-model="query" :placeholder="t('settings.sampleData.searchPlaceholder')" />
      <AppChips v-model="activeGroup" :options="filters" />
    </div>

    <AppEmptyState
      v-if="!visibleGroups.length && !visiblePacks.length"
      :description="t('common.noMatch', { query })"
    />

    <section v-if="visiblePacks.length" class="dataset-section">
      <h3 class="dataset-title">{{ t("settings.sampleData.playerPacks") }}</h3>
      <div class="dataset-grid">
        <MarketTile
          v-for="pack in visiblePacks"
          :key="pack.id"
          :title="pack.label"
          :description="t('settings.sampleData.packMeta', { n: pack.players.length })"
          @click="loadPlayerPack(pack)"
        >
          <template #crests>
            <PlayerAvatar
              v-for="(star, i) in starsOf(pack)"
              :key="star.name"
              :name="star.name"
              :color="PACK_COLORS[i]"
              :size="24"
            />
          </template>
        </MarketTile>
      </div>
    </section>

    <section v-for="group in visibleGroups" :key="group.key" class="dataset-section">
      <h3 class="dataset-title">
        {{ group.title }}
        <AppButton
          v-if="browsing && group.items.length > PREVIEW_ROWS"
          variant="text"
          size="xs"
          @click="showGroup(group.key)"
        >
          {{ t("settings.sampleData.seeAll") }} ({{ group.items.length }})
          <AppIcon :icon="ChevronRight" size="sm" />
        </AppButton>
      </h3>
      <div class="dataset-grid">
        <MarketTile
          v-for="ds in rowsOf(group)"
          :key="ds.label"
          :title="ds.label"
          :description="metaOf(ds)"
          @click="loadDataset(ds)"
        >
          <template #crests>
            <template v-for="team in ds.preview.slice(0, PREVIEW_CRESTS)" :key="team.id">
              <FlagCircle v-if="team.flag" :code="team.flag" :size="24" />
              <span v-else class="dataset-dot" :style="{ background: team.color }" />
            </template>
          </template>
        </MarketTile>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* ── Search + category filter ── */
.dataset-toolbar {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  margin-bottom: var(--sp-4);
  /* Clears the sticky header when scrolled into view. */
  scroll-margin-top: calc(var(--sticky-top) + var(--sp-4));
}

.dataset-section + .dataset-section {
  margin-top: var(--sp-4);
}
.dataset-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-2);
  min-height: var(--control-sm);
  margin: 0 0 var(--sp-1) var(--sp-1);
  font-size: var(--fs-md);
  font-weight: 700;
}
[dir="rtl"] .dataset-title :deep(svg) {
  transform: scaleX(-1);
}

.dataset-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--sp-2);
}
@media (min-width: 641px) {
  .dataset-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.dataset-dot {
  width: 24px;
  height: 24px;
}
</style>
