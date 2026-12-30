<script setup lang="ts">
/**
 * Settings: search, a coloured tile per category, and the plain list of
 * everything that is not a setting. A search lists the matching settings with
 * their live controls, so most changes need no second page.
 */
import { computed, nextTick, onMounted, ref } from "vue"
import { onBeforeRouteLeave, useRoute, useRouter } from "vue-router"
import { useI18n } from "vue-i18n"
import { ChevronRight, X } from "@lucide/vue"
import { AppButton, AppEmptyState, AppIcon, AppSearchInput } from "@/shared/ui"
import SettingsCard from "./components/SettingsCard.vue"
import SettingsSheets from "./components/SettingsSheets.vue"
import { useAvailableSettings } from "./composables/useSettingActions"
import { useSettingsAnalytics } from "./composables/useSettingsAnalytics"
import { useSettingsSearch } from "./composables/useSettingsSearch"
import { MORE_ITEMS, oldCategoryPath, SETTING_CATEGORIES } from "./utils/settingsIndex"
import type { SettingCategory, SettingItem } from "./utils/settingsIndex"
import { searchSettings } from "./utils/searchSettings"

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { query, wantsFocus } = useSettingsSearch()
const isAvailable = useAvailableSettings()

const moved = oldCategoryPath(route.query.category)
if (moved) void router.replace(moved)
useSettingsAnalytics()

const entries = computed(() => {
  const entry = (item: SettingItem, category?: SettingCategory, group?: string) => ({
    item,
    category,
    label: t(item.label),
    rest: [
      item.keywords,
      item.desc && t(item.desc),
      group && t(group),
      category && t(category.title),
      ...(item.type === "options" ? item.options.map((o) => t(o.label, o.args ?? {})) : []),
    ].join(" "),
  })
  return [
    ...SETTING_CATEGORIES.flatMap((category) =>
      category.groups.flatMap((group) =>
        group.items.filter(isAvailable).map((item) => entry(item, category, group.title))
      )
    ),
    ...MORE_ITEMS.map((item) => entry(item)),
  ]
})

/** The hits per category, in the order of the best one of each. */
const results = computed(() => {
  const byCategory = new Map<SettingCategory | undefined, SettingItem[]>()
  for (const { category, item } of searchSettings(query.value, entries.value)) {
    byCategory.set(category, [...(byCategory.get(category) ?? []), item])
  }
  return [...byCategory].map(([category, items]) => ({ category, items }))
})

const searchBox = ref<HTMLElement | null>(null)
const focusSearch = () => searchBox.value?.querySelector("input")?.focus()

function clear() {
  query.value = ""
  void nextTick(focusSearch)
}

onMounted(() => {
  if (wantsFocus.value) focusSearch()
  wantsFocus.value = false
})
// Back from a category the results are still there; from anywhere else they are not.
onBeforeRouteLeave((to) => {
  if (!to.path.startsWith("/settings/")) query.value = ""
})
</script>

<template>
  <div class="page">
    <h1 class="page-title">{{ t("settings.title") }}</h1>

    <div ref="searchBox" class="search" role="search">
      <AppSearchInput
        v-model="query"
        :placeholder="t('settings.search.placeholder')"
        @keydown.enter="($event.target as HTMLElement).blur()"
        @keydown.esc="clear"
      />
      <AppButton
        v-if="query"
        variant="text"
        icon-only
        class="clear"
        :aria-label="t('settings.search.clear')"
        @click="clear"
      >
        <AppIcon :icon="X" size="sm" />
      </AppButton>
    </div>

    <template v-if="query.trim()">
      <SettingsCard
        v-for="{ category, items } in results"
        :key="category?.id ?? 'more'"
        :items="items"
      >
        <template v-if="category" #title>
          <RouterLink
            class="from"
            :to="{ path: `/settings/${category.id}`, query: { item: items[0].id } }"
            :style="category.colors"
          >
            <i class="from-color" />
            {{ t(category.title) }}
            <AppIcon :icon="ChevronRight" size="sm" class="from-chevron" />
          </RouterLink>
        </template>
      </SettingsCard>
      <AppEmptyState v-if="!results.length" role="status" :title="t('common.noMatch', { query })" />
    </template>

    <template v-else>
      <nav class="tiles" :aria-label="t('settings.title')">
        <RouterLink
          v-for="category in SETTING_CATEGORIES"
          :key="category.id"
          class="tile"
          :to="`/settings/${category.id}`"
          :style="category.colors"
        >
          <component :is="category.icon" :size="26" class="tile-icon" aria-hidden="true" />
          <strong class="tile-name">{{ t(category.title) }}</strong>
          <span class="tile-contents">{{ t(category.contents) }}</span>
        </RouterLink>
      </nav>
      <SettingsCard :items="MORE_ITEMS" />
    </template>

    <SettingsSheets />
  </div>
</template>

<style scoped>
.search {
  position: sticky;
  top: var(--sticky-top);
  z-index: var(--z-sticky);
  display: flex;
  margin-inline: calc(var(--sp-4) * -1);
  padding: var(--sp-2) var(--sp-4) var(--sp-3);
  background: var(--bg);
}
.search :deep(.search-field-input) {
  padding-inline-end: 44px;
}
.clear {
  position: absolute;
  inset-inline-end: calc(var(--sp-4) + var(--sp-1));
  top: var(--sp-2);
}

.tiles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--sp-2);
}
.tile {
  display: flex;
  flex-direction: column;
  min-height: 148px;
  padding: var(--sp-4);
  border-radius: var(--radius-lg);
  background: var(--t-color);
  color: var(--t-ink);
  transition: transform var(--dur-fast) var(--ease);
}
.tile:hover {
  color: var(--t-ink);
  text-decoration: none;
}
.tile:active {
  transform: scale(0.98);
}
.tile:focus-visible {
  border-radius: var(--radius-lg);
  outline: 3px solid var(--text);
  outline-offset: 2px;
}
.tile-icon {
  margin-bottom: auto;
  color: var(--t-accent);
}
.tile-name {
  margin-top: var(--sp-3);
  font-size: 19px;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.2;
  overflow-wrap: break-word;
  hyphens: auto;
}
.tile-contents {
  margin-top: var(--sp-1);
  font-size: var(--fs-sm);
  font-weight: 500;
  line-height: 1.35;
}

.from {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  min-height: 44px;
  padding: var(--sp-1) var(--sp-4) 0;
  font-size: var(--fs-sm);
  font-weight: 600;
  color: var(--text);
}
.from:hover {
  color: var(--text);
}
.from-color {
  width: 12px;
  height: 12px;
  border-radius: 4px;
  background: var(--t-color);
}
.from-chevron {
  margin-inline-start: auto;
  color: var(--text-muted);
}

@media (max-width: 600px) {
  .search {
    top: var(--safe-top);
    margin-inline: calc(var(--sp-2) * -1);
    padding-inline: var(--sp-2);
  }
  /* Behind the status bar, where the page would show through. */
  .search::before {
    content: "";
    position: absolute;
    bottom: 100%;
    inset-inline: 0;
    height: var(--safe-top);
    background: var(--bg);
  }
  .page-title {
    position: relative;
    z-index: calc(var(--z-sticky) + 1);
  }
  .clear {
    inset-inline-end: calc(var(--sp-2) + var(--sp-1));
  }
  .tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .tile {
    min-height: 132px;
    padding: var(--sp-3);
  }
}
@media (prefers-reduced-motion: reduce) {
  .tile {
    transition: none;
  }
}
</style>
