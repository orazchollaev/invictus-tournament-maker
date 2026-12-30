<script setup lang="ts">
/**
 * Three tabs: "Built-in" is the datasets shipped with the app (offline, every
 * platform), "Community" the online market, "Creators" the people publishing
 * to it. Every "pick a dataset" link in the app lands on the built-in tab via
 * `?tab=offline`.
 *
 * Below the tabs each one has a single toolbar row — search, plus the shared
 * filter button on the community list — the same header every list page has.
 */
import { computed, ref, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useI18n } from "vue-i18n"
import { ArrowLeft, Store, Upload } from "@lucide/vue"
import { AppButton, AppButtonGroup, AppEmptyState, AppIcon, AppSearchInput } from "@/shared/ui"
import { useMarketStore } from "@/data/market/store"
import { useMarketActions } from "@/features/market/composables/useMarketActions"
import MarketBuiltinDatasets from "@/pages/market/components/MarketBuiltinDatasets.vue"
import MarketCreatorSheet from "@/pages/market/components/MarketCreatorSheet.vue"
import MarketCreators from "@/pages/market/components/MarketCreators.vue"
import MarketDetailSheet from "@/pages/market/components/MarketDetailSheet.vue"
import MarketFilterMenu from "@/pages/market/components/MarketFilterMenu.vue"
import MarketListingCard from "@/pages/market/components/MarketListingCard.vue"
import MarketPublishSheet from "@/pages/market/components/MarketPublishSheet.vue"
import type { MarketCreator, MarketListing, MarketSort } from "@/data/market/types"

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const market = useMarketStore()
const actions = useMarketActions()

type Tab = "offline" | "online" | "creators"
const TABS: readonly Tab[] = ["offline", "online", "creators"]

const tabs = computed(() => [
  { value: "offline", label: t("market.tabBuiltin") },
  { value: "online", label: t("market.tabCommunity") },
  { value: "creators", label: t("market.creators.tab") },
])

function initialTab(): Tab {
  if (!market.available) return "offline"
  const asked = route.query.tab as Tab
  return TABS.includes(asked) ? asked : "online"
}

const tab = ref<Tab>(initialTab())

// Kept in the URL so going back to the market returns to the same tab.
function selectTab(value: string) {
  tab.value = TABS.includes(value as Tab) ? (value as Tab) : "online"
  query.value = ""
  void router.replace({ query: { ...route.query, tab: tab.value } })
}

const query = ref("")
const selected = ref<MarketListing | null>(null)
const creator = ref<MarketCreator | null>(null)
const publishing = ref(false)

const typeFilter = ref<"all" | MarketListing["type"]>("all")

// Searches and filters what is already loaded: a server-side query would need
// an index per sort order, and a page is only 20 small documents anyway.
const visible = computed(() => {
  const q = query.value.trim().toLowerCase()
  return market.listings.filter(
    (l) =>
      (typeFilter.value === "all" || l.type === typeFilter.value) &&
      (!q || [l.label, l.description, l.authorName].some((s) => s.toLowerCase().includes(q)))
  )
})

// Signing in is asked for only here, at the moment it is needed. Account
// management (sign out, delete) lives in Settings → Market.
async function openPublish() {
  if (await actions.ensureSignedIn()) publishing.value = true
}

// The network is touched only once an online tab is actually opened.
watch(
  tab,
  async (value) => {
    if (value === "offline") return
    await market.init()
    // The winner's badge shows on their datasets too, so it loads with either tab.
    void market.loadChampions()
    if (value === "online" && !market.listings.length) await market.load(true)
    if (value === "creators" && !market.creators.length) await market.loadCreators()
  },
  { immediate: true }
)
</script>

<template>
  <div class="page market">
    <div class="page-top page-top--lead">
      <AppButton icon-only :aria-label="t('common.back')" @click="router.back()">
        <AppIcon :icon="ArrowLeft" size="md" />
      </AppButton>
      <h2 class="page-title market-title">{{ t("market.title") }}</h2>
      <AppButton v-if="market.available && tab !== 'offline'" variant="filled" @click="openPublish">
        <AppIcon :icon="Upload" size="sm" />
        {{ t("market.publish") }}
      </AppButton>
    </div>

    <AppButtonGroup
      v-if="market.available"
      :model-value="tab"
      :options="tabs"
      block
      class="market-tabs"
      @update:model-value="selectTab"
    />

    <MarketBuiltinDatasets v-if="tab === 'offline'" />

    <template v-else-if="tab === 'creators'">
      <div class="search-row">
        <AppSearchInput v-model="query" :placeholder="t('market.creators.search')" />
      </div>
      <MarketCreators :query="query" @open="creator = $event" />
    </template>

    <template v-else>
      <div class="search-row">
        <AppSearchInput v-model="query" :placeholder="t('market.search')" />
        <MarketFilterMenu
          v-model:type="typeFilter"
          :sort="market.sort"
          @update:sort="market.setSort($event as MarketSort)"
        />
      </div>

      <p v-if="market.failed" class="market-note">
        {{ t("market.networkError") }}
        <AppButton size="xs" @click="market.load(!market.listings.length)">
          {{ t("market.retry") }}
        </AppButton>
      </p>

      <AppEmptyState
        v-else-if="!market.loading && !visible.length"
        :icon="Store"
        :description="query ? t('market.noMatch', { query }) : t('market.empty')"
      />

      <div v-if="visible.length" class="market-list">
        <MarketListingCard v-for="l in visible" :key="l.id" :listing="l" @click="selected = l" />
      </div>

      <p v-if="market.loading" class="market-note">{{ t("market.loading") }}</p>
      <AppButton
        v-else-if="market.cursor && !market.failed"
        variant="text"
        block
        @click="market.load()"
      >
        {{ t("market.loadMore") }}
      </AppButton>
    </template>

    <MarketCreatorSheet
      v-if="creator"
      :creator="creator"
      @close="creator = null"
      @select="selected = $event"
    />
    <MarketDetailSheet v-if="selected" :listing="selected" @close="selected = null" />
    <MarketPublishSheet v-if="publishing" @close="publishing = false" />
  </div>
</template>

<style scoped>
.market-title {
  flex: 1;
  min-width: 0;
}

.market-tabs {
  margin-bottom: var(--sp-3);
}

.market-list {
  display: grid;
  gap: var(--sp-2);
}
@media (min-width: 641px) {
  .market-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.market-note {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--sp-2);
  margin: var(--sp-3) 0;
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
</style>
