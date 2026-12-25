import { createApp, toRaw } from "vue"
import { createPinia } from "pinia"
import { createPersistedStatePlugin } from "pinia-plugin-persistedstate-2"

import router from "@/app/router"
import App from "@/app/App.vue"
import i18n, { isRtl, loadLocale } from "@/shared/i18n"
import type { Locale } from "@/shared/i18n"
import { initPush } from "@/app/composables/usePush"
import { initAnalytics, logScreenView, logError } from "@/shared/composables/useAnalytics"
import { initAppOpenAd } from "@/app/composables/useAppOpenAd"
import { initAdClock } from "@/shared/lib/admob"
import { idbStorage } from "@/shared/lib/idbStorage"
import { breadcrumb, setCrashKey } from "@/shared/lib/crashlytics"
import { useTournamentStore } from "@/data/tournament/store"
import { useTeamsStore } from "@/data/teams/store"
import { usePlayersStore } from "@/data/players/store"
import { useSettingsStore } from "@/data/settings/store"
import { useProStore } from "@/data/pro/store"

import "./assets/style/index.css"

// Android WebViews older than Chromium 93 don't have Object.hasOwn — Pinia's
// $patch (used on every hydration) and some UI internals call it directly,
// and it throwing there crashes hydration before app.mount() ever runs. A
// tiny polyfill up front is cheaper than pinning every dependency around it.
if (typeof Object.hasOwn !== "function") {
  Object.hasOwn = (obj: object, prop: PropertyKey) =>
    Object.prototype.hasOwnProperty.call(obj, prop)
}

/**
 * The persistence plugin fires on every state mutation and, by default,
 * `JSON.stringify`s the whole store synchronously right then — on the same
 * thread that just needs to close the score modal and repaint the table.
 * Now that a played match carries a full report (lineups, events, ratings),
 * that stringify is heavy enough to be felt as lag on every single save.
 *
 * This defers the actual stringify to idle time, after the browser has had
 * a chance to paint the result the user is waiting on. It reads `state` at
 * the moment it actually runs, not when scheduled, so a burst of mutations
 * from one save collapses into a single stringify of the latest values
 * instead of one per mutation.
 */
const idleScheduled = new WeakMap<object, Promise<string>>()

/**
 * Below the top level, stringify the plain objects behind the reactive proxies: a
 * read through a proxy's get trap for every field of every player and team is much
 * slower. The top level is left alone — a setup store's raw state holds its refs
 * themselves, which the proxy unwraps.
 */
function unwrapReactive(key: string, value: unknown): unknown {
  return key !== "" && value !== null && typeof value === "object" ? toRaw(value) : value
}
function idleSerialize(state: object): Promise<string> {
  const pending = idleScheduled.get(state)
  if (pending) return pending

  const promise = new Promise<string>((resolve) => {
    const run = () => {
      idleScheduled.delete(state)
      resolve(JSON.stringify(state, unwrapReactive))
    }
    if (typeof requestIdleCallback === "function") requestIdleCallback(run, { timeout: 500 })
    else setTimeout(run, 0)
  })
  idleScheduled.set(state, promise)
  return promise
}

const pinia = createPinia()
const persistedStatePlugin = createPersistedStatePlugin({
  storage: idbStorage,
  serialize: idleSerialize,
})
pinia.use(persistedStatePlugin)

async function bootstrap() {
  try {
    const raw = await idbStorage.getItem("settings")
    if (raw) {
      const saved = JSON.parse(raw)
      const locale = saved?.locale as Locale
      if (locale && locale !== "en") {
        await loadLocale(locale)
        i18n.global.locale.value = locale
        document.documentElement.setAttribute("lang", locale)
        document.documentElement.setAttribute("dir", isRtl(locale) ? "rtl" : "ltr")
      }
    }
  } catch {}

  const app = createApp(App)
  // ErrorBoundary catches what happens inside the router view and swaps in a
  // retry panel. This is the net under everything it cannot see — a throw from
  // the app shell itself, or from a lifecycle hook above the boundary — so a
  // crash is at least reported rather than only leaving a dead screen.
  app.config.errorHandler = (error, _instance, info) => {
    void logError(`vue:${info}`, error)
  }
  app.use(pinia)
  app.use(router)
  app.use(i18n)

  // Matches played before v2.2.0 get stamped as legacy so the event engine
  // never invents scorers for them. Has to wait for hydration, or there
  // would be nothing to stamp.
  //
  // The tournament store opts out of the plugin above entirely and persists
  // everything (`tournaments`, `active`, `statsMigrated`) by hand — see
  // data/tournament/store/index.ts and data/tournament/persistence.ts. Pinia's
  // own `$subscribe`, which the plugin relies on, deep-watches the whole
  // store state regardless of `includePaths`, which made every match save
  // pay for a full traversal of every loaded tournament.
  const tournamentStore = useTournamentStore()
  try {
    await tournamentStore.hydrate()
  } catch {}
  try {
    tournamentStore.migrateLegacyMatchStats()
  } catch {}

  // teams/players/settings/pro hydrate through the persistedstate plugin, which
  // reads idb asynchronously but starts persisting on mutation immediately —
  // if any code mutated one of these stores before its read resolved, that
  // mutation's $subscribe write would beat the read and permanently overwrite
  // the real saved data with whatever the store started as (e.g. an empty
  // teams list). Waiting for every store's own hydration here, before mount
  // lets anything run, closes that window entirely.
  const teamsStore = useTeamsStore()
  const playersStore = usePlayersStore()
  const settingsStore = useSettingsStore()
  const proStore = useProStore()
  try {
    // isReady() only ever resolves via the plugin's own internal callback —
    // if hydration throws before that callback runs, the promise never
    // settles at all, not even a rejection. A timeout race keeps a stuck
    // hydration from turning into a permanently blank screen.
    const timeout = new Promise((resolve) => setTimeout(resolve, 3000))
    await Promise.race([
      Promise.all([
        teamsStore.$persistedState.isReady(),
        playersStore.$persistedState.isReady(),
        settingsStore.$persistedState.isReady(),
        proStore.$persistedState.isReady(),
      ]),
      timeout,
    ])
  } catch {}

  app.mount("#app")

  void initPush()
  void initAnalytics()
  // Only the ad clock, Remote Config and the foreground listener start here.
  // AdMob itself, and every ad, is loaded when it is due — see shared/lib/admob.ts for
  // why nothing is held at launch.
  initAdClock()
  initAppOpenAd()
  // A crash report is far easier to reproduce knowing the language it ran in
  // and the screens that led to it.
  void setCrashKey("locale", String(i18n.global.locale.value))
  router.afterEach((to) => {
    void logScreenView(to.path)
    void breadcrumb(`screen ${to.path}`)
  })
}

// A rejection nobody awaited used to surface as a console line and nothing
// else. Both of these are best-effort reporters: they never swallow anything
// the app was going to handle, they just make sure it was seen.
window.addEventListener("unhandledrejection", (event) => {
  void logError("unhandledrejection", event.reason)
})
window.addEventListener("error", (event) => {
  // The browser's "ResizeObserver loop …" notice is a warning, not a failure:
  // nothing threw, and the skipped notifications arrive next frame. Reporting
  // it would bury real crashes under the hundreds a busy page can produce.
  if (!event.error && /ResizeObserver loop/.test(event.message)) return
  void logError("window", event.error ?? event.message)
})

// Anything that escapes bootstrap's own try blocks — `app.mount` above all —
// leaves a blank page. It cannot be recovered from here, but it can be
// reported, which is the difference between a diagnosable crash and a silent
// one.
bootstrap().catch((error) => {
  void logError("bootstrap", error)
})
