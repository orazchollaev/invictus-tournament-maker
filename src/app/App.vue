<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref } from "vue"
import { useRouter } from "vue-router"
import { App } from "@capacitor/app"
import AppHeader from "@/app/layout/AppHeader.vue"
import AppMobileBottomNav from "@/app/layout/AppMobileBottomNav.vue"
import AppOnboarding from "@/app/layout/AppOnboarding.vue"
import ErrorBoundary from "@/app/layout/ErrorBoundary.vue"
import { AppDialog } from "@/shared/ui"
import MusicController from "@/features/music/components/MusicController.vue"
import { useProAppearance } from "@/features/pro/composables/useProAppearance"
import { useSettingsStore } from "@/data/settings/store"
import { useTeamsStore } from "@/data/teams/store"
import { useTournamentStore } from "@/data/tournament/store"
import { scheduleSupportPrompt, supportOpen } from "@/features/support/composables/useSupport"
import { scheduleOtherAppPrompt } from "@/features/announcements/composables/useOtherApp"
import { scheduleWinterPrompt, useWinter } from "@/features/winter/composables/useWinter"
import { logEvent } from "@/shared/composables/useAnalytics"
import { handleBackButton } from "@/shared/composables/useBackStack"
import { flushPendingSaves } from "@/data/tournament/persistence/saveQueue"
import { showUnreadableNotice } from "@/app/composables/useUnreadableNotice"
import {
  currentAnnouncement,
  initAnnouncements,
} from "@/features/announcements/composables/useAnnouncements"

// Loaded when first opened: through the settings barrel, a static import pulled
// every settings component (and the QR code library) into the launch bundle.
const SettingsSupportModal = defineAsyncComponent(
  () => import("@/features/support/components/SettingsSupportModal.vue")
)
// Only in the winter season, so the rest of the year it is never loaded.
const WinterSnow = defineAsyncComponent(() => import("@/features/winter/components/WinterSnow.vue"))
const WinterLights = defineAsyncComponent(
  () => import("@/features/winter/components/WinterLights.vue")
)
const { active: winter } = useWinter()

// Most launches have no announcement to show, so the sheet loads only when one does.
const AnnouncementSheet = defineAsyncComponent(
  () => import("@/features/announcements/components/AnnouncementSheet.vue")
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

useProAppearance()

const router = useRouter()
const ROOT_PATHS = ["/tournaments", "/teams", "/history", "/settings"]

const DETAIL_PAGE_PATTERNS = [
  /^\/tournaments\/[^/]+$/,
  /^\/tournaments\/series\/[^/]+$/,
  /^\/tournaments\/[^/]+\/settings$/,
  /^\/teams\/[^/]+$/,
  /^\/players\/[^/]+$/,
  /^\/history\/[^/]+$/,
  /^\/settings\/[^/]+$/,
]
const hideBottomNav = computed(() =>
  DETAIL_PAGE_PATTERNS.some((pattern) => pattern.test(router.currentRoute.value.path))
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
  void showUnreadableNotice()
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
</style>
