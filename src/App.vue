<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref, watch } from "vue"
import { useRouter } from "vue-router"
import { App } from "@capacitor/app"
import { AppHeader, AppMobileBottomNav, AppOnboarding, ErrorBoundary } from "@/components/layout"
import { AppDialog } from "@/components/ui"
import { MusicController } from "@/modules/music/components"
// By file, not through the market barrel: the barrel's MarketBuiltinDatasets pulls
// useDataManagement and every bundled sample dataset into the launch bundle.
import MarketFab from "@/modules/market/components/MarketFab.vue"
import { usePlayersStore } from "@/modules/players/store"
import { useSettingsStore } from "@/modules/settings/store"
import { useTeamsStore } from "@/modules/teams/store"
import { useTournamentStore } from "@/modules/tournament/store"
import { useStatusBar } from "@/composables/useStatusBar"
import { scheduleSupportPrompt, supportOpen } from "@/composables/useSupport"
import { scheduleOtherAppPrompt } from "@/composables/useOtherApp"
import { scheduleWinterPrompt, useWinter } from "@/composables/useWinter"
import { logEvent } from "@/composables/useAnalytics"
import { handleBackButton } from "@/composables/useBackStack"
import { flushPendingSaves } from "@/modules/tournament/services/persistence"
import {
  currentAnnouncement,
  initAnnouncements,
} from "@/modules/announcements/composables/useAnnouncements"

// Loaded when first opened: through the settings barrel, a static import pulled
// every settings component (and the QR code library) into the launch bundle.
const SettingsSupportModal = defineAsyncComponent(
  () => import("@/modules/settings/components/SettingsSupportModal.vue")
)
// Only in the winter season, so the rest of the year it is never loaded.
const WinterSnow = defineAsyncComponent(() => import("@/components/layout/WinterSnow.vue"))
const WinterLights = defineAsyncComponent(() => import("@/components/layout/WinterLights.vue"))
const { active: winter } = useWinter()

// Most launches have no announcement to show, so the sheet loads only when one does.
const AnnouncementSheet = defineAsyncComponent(
  () => import("@/modules/announcements/components/AnnouncementSheet.vue")
)

const settings = useSettingsStore()

// The flag is new, so everyone who updated has it unset. Anyone with data is
// not a first-time user: stores are hydrated before the app mounts.
if (
  !settings.onboardingSeen &&
  (useTournamentStore().tournaments.length > 0 || useTeamsStore().teams.length > 0)
) {
  settings.onboardingSeen = true
}

const { setTheme } = useStatusBar()
watch(() => settings.theme, setTheme, { immediate: true })

const router = useRouter()
const ROOT_PATHS = ["/tournaments", "/teams", "/history", "/settings"]

const DETAIL_PAGE_PATTERNS = [
  /^\/tournaments\/[^/]+$/,
  /^\/tournaments\/[^/]+\/settings$/,
  /^\/teams\/[^/]+$/,
  /^\/players\/[^/]+$/,
  /^\/history\/[^/]+$/,
]
const hideBottomNav = computed(() =>
  DETAIL_PAGE_PATTERNS.some((pattern) => pattern.test(router.currentRoute.value.path))
)

// One market button for every list page, mounted here rather than on each
// page: a copy per page left with the page and came back with the next one,
// so it blinked on every tab switch.
const MARKET_FAB_PATHS = ["/tournaments", "/teams", "/players", "/history"]
const showMarketFab = computed(() => MARKET_FAB_PATHS.includes(router.currentRoute.value.path))
const playersStore = usePlayersStore()
// The players page has its own round "delete all" button in that corner.
const marketFabStacked = computed(
  () => router.currentRoute.value.path === "/players" && playersStore.players.length > 0
)

const transitionName = ref("page")

let backButtonListener: (() => void) | null = null
let appStateListener: (() => void) | null = null

// A foreground period is what "a session" means for this event: it starts
// when the app comes to front (cold start, or resumed from background) and
// ends when it goes back — a launch nobody returns to reads the same as one
// that was closed right away, since `visibilitychange`/`beforeunload` are not
// reliable on Android once the OS can kill the process outright.
let sessionStartedAt = Date.now()

onMounted(async () => {
  // Where the header shows (wider than a phone) it pads the status bar itself.
  const wide = window.matchMedia("(min-width: 601px)")
  const syncHeaderPads = () =>
    document.documentElement.classList.toggle("header-pads", wide.matches)
  syncHeaderPads()
  wide.addEventListener("change", syncHeaderPads)
  void logEvent("app_open")
  scheduleSupportPrompt()
  scheduleOtherAppPrompt()
  scheduleWinterPrompt()
  initAnnouncements(router)

  const backHandle = await App.addListener("backButton", () => {
    // An open sheet, dialog or menu closes first; only then does back navigate.
    if (handleBackButton()) return
    const currentPath = router.currentRoute.value.path
    if (ROOT_PATHS.includes(currentPath)) {
      App.exitApp()
    } else {
      router.back()
    }
  })
  backButtonListener = () => backHandle.remove()

  const stateHandle = await App.addListener("appStateChange", ({ isActive }) => {
    if (isActive) {
      sessionStartedAt = Date.now()
      return
    }
    // Debounced tournament saves may still be waiting; Android can kill the
    // process once it is backgrounded, so write them now.
    flushPendingSaves()
    const minutes = Math.round(((Date.now() - sessionStartedAt) / 60000) * 10) / 10
    void logEvent("session_end", { minutes })
  })
  appStateListener = () => stateHandle.remove()
})

onUnmounted(() => {
  backButtonListener?.()
  appStateListener?.()
})
</script>

<template>
  <div class="app-root">
    <AppHeader />
    <main class="app-main" :class="{ 'app-main--no-nav': hideBottomNav }">
      <ErrorBoundary>
        <RouterView v-slot="{ Component }">
          <Transition :name="transitionName" mode="out-in">
            <component :is="Component" />
          </Transition>
        </RouterView>
      </ErrorBoundary>
    </main>
    <template v-if="winter">
      <WinterSnow />
      <WinterLights />
    </template>
    <AppDialog />
    <AppOnboarding v-if="!settings.onboardingSeen" />
    <SettingsSupportModal v-if="supportOpen" @close="supportOpen = false" />
    <AnnouncementSheet v-if="currentAnnouncement" :announcement="currentAnnouncement" />
    <MusicController />
    <Transition name="market-fab">
      <MarketFab v-if="showMarketFab" :stacked="marketFabStacked" />
    </Transition>
    <Transition name="mobile-nav">
      <AppMobileBottomNav v-if="!hideBottomNav" />
    </Transition>
  </div>
</template>

<style>
/* 100% rather than 100vh: <html> already pads the status bar (--safe-top),
   so #app is shorter than the viewport and 100vh would overflow it by that
   inset, leaving a small scroll on Android. min-height (not height) keeps the
   bottom-nav spacer in .app-main::after inside the scrolling content. */
.app-root {
  min-height: 100%;
}

.app-main::after {
  content: "";
  display: block;
  height: calc(var(--mobile-nav-offset) + var(--sp-4));
}

.app-main--no-nav::after {
  height: var(--safe-bottom);
}

.mobile-nav-enter-active,
.mobile-nav-leave-active {
  transition:
    transform var(--dur) var(--ease),
    opacity var(--dur) var(--ease);
}

.mobile-nav-enter-from,
.mobile-nav-leave-to {
  transform: translateY(120%);
  opacity: 0;
}

/* Only when leaving the list pages for a detail page, or coming back. */
.market-fab-enter-active,
.market-fab-leave-active {
  transition:
    transform var(--dur) var(--ease),
    opacity var(--dur) var(--ease);
}

.market-fab-enter-from,
.market-fab-leave-to {
  transform: translateY(12px);
  opacity: 0;
}
</style>
