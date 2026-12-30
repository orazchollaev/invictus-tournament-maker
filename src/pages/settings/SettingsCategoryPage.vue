<script setup lang="ts">
/** One category of settings, with the others a tap away in the tabs. */
import { computed, nextTick, onMounted, ref, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useI18n } from "vue-i18n"
import { Search } from "@lucide/vue"
import { AppButton, AppIcon, AppPageHeader, AppTab, AppTabs } from "@/shared/ui"
import { isRtl, type Locale } from "@/shared/i18n"
import { useSharedResizeObserver } from "@/shared/composables/useSharedResizeObserver"
import SettingsCard from "./components/SettingsCard.vue"
import SettingsSheets from "./components/SettingsSheets.vue"
import { useAvailableSettings } from "./composables/useSettingActions"
import { useSettingsAnalytics } from "./composables/useSettingsAnalytics"
import { useSettingsSearch } from "./composables/useSettingsSearch"
import { SETTING_CATEGORIES } from "./utils/settingsIndex"

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const { query, wantsFocus } = useSettingsSearch()
const isAvailable = useAvailableSettings()
useSettingsAnalytics()

// The page fades out with the next route already current, so it keeps its last category.
const category = ref(find() ?? SETTING_CATEGORIES[0])
function find() {
  return SETTING_CATEGORIES.find((c) => c.id === route.params.category)
}

const groups = computed(() =>
  category.value.groups
    .map((group) => ({ ...group, items: group.items.filter(isAvailable) }))
    .filter((group) => group.items.length)
)

/** Categories replace each other, so back always leads to the settings page. */
function open(id: string) {
  void router.replace(`/settings/${id}`)
}
function goHome() {
  if (history.state?.back === "/settings") router.back()
  else void router.replace("/settings")
}
function search() {
  query.value = ""
  wantsFocus.value = true
  goHome()
}

/* The header sticks with everything above its tabs pushed off the screen, so a
   scroll leaves only the tabs. How much that is depends on the text. */
const header = ref<InstanceType<typeof AppPageHeader> | null>(null)
const headerEl = computed(() => header.value?.$el as HTMLElement | undefined)
const aboveTabs = ref(0)
function measure() {
  const tabs = headerEl.value?.querySelector<HTMLElement>(".page-header-tabs")
  if (tabs) aboveTabs.value = headerEl.value!.offsetHeight - tabs.offsetHeight
}
useSharedResizeObserver(headerEl, measure)

function showTab(behavior: ScrollBehavior) {
  const tab = headerEl.value?.querySelector<HTMLElement>('[role="tab"][data-state="active"]')
  const strip = tab?.parentElement
  if (!tab || !strip) return
  const left = tab.offsetLeft - strip.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2
  strip.scrollTo({ left, behavior })
}

onMounted(() => {
  measure()
  window.scrollTo(0, 0)
  showTab("instant")
  if (typeof route.query.item === "string") {
    document
      .querySelector(`[data-setting="${CSS.escape(route.query.item)}"]`)
      ?.scrollIntoView({ block: "center" })
  }
})

watch(
  () => route.params.category,
  async () => {
    const next = find()
    if (!next || next === category.value) return
    category.value = next
    await nextTick()
    // A folded header stays folded: the new category starts right under the tabs.
    window.scrollTo(0, Math.min(window.scrollY, aboveTabs.value))
    showTab("smooth")
  }
)
</script>

<template>
  <div class="page">
    <AppPageHeader
      ref="header"
      class="header"
      :style="{ '--above-tabs': `${aboveTabs}px` }"
      :title="t(category.title)"
      :subtitle="t(category.contents)"
      :colors="category.colors"
      @back="goHome"
    >
      <template #actions>
        <AppButton icon-only :aria-label="t('settings.search.placeholder')" @click="search">
          <AppIcon :icon="Search" size="md" />
        </AppButton>
      </template>
      <template #tabs>
        <AppTabs
          :model-value="category.id"
          :dir="isRtl(locale as Locale) ? 'rtl' : 'ltr'"
          @update:model-value="open"
        >
          <AppTab v-for="c in SETTING_CATEGORIES" :key="c.id" :value="c.id">
            {{ t(c.title) }}
          </AppTab>
        </AppTabs>
      </template>
    </AppPageHeader>

    <p v-if="category.note" class="note">{{ t(category.note) }}</p>
    <SettingsCard
      v-for="group in groups"
      :key="group.items[0].id"
      :title="group.title && t(group.title)"
      :items="group.items"
      :highlighted="route.query.item"
    />

    <SettingsSheets />
  </div>
</template>

<style scoped>
.header {
  position: sticky;
  top: calc(var(--sticky-top) - var(--above-tabs));
  z-index: var(--z-sticky);
}
.header :deep(.tabs) {
  overflow-x: auto;
  scrollbar-width: none;
}
.header :deep(.tabs)::-webkit-scrollbar {
  display: none;
}
.header :deep(.phase-tab) {
  white-space: nowrap;
}
.note {
  margin: var(--sp-3) var(--sp-4) 0;
  font-size: var(--fs-sm);
  line-height: 1.45;
  color: var(--text-muted);
}

@media (max-width: 600px) {
  .header {
    top: calc(var(--safe-top) - var(--above-tabs));
  }
}
</style>
