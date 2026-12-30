import { createRouter, createWebHashHistory } from "vue-router"

/**
 * Every route below is a dynamic import, so a navigation can fail for a reason
 * that has nothing to do with the route: the chunk it names is no longer on the
 * server. That is the normal state of a tab left open across a deploy — the
 * build it was served is gone, and the first navigation afterwards rejects with
 * a fetch error rather than rendering anything. Vue Router reports it here and
 * then leaves the user on a page whose tap did nothing.
 *
 * Reloading is the whole fix: the next launch fetches the current build's
 * index and its hashed chunks. Guarded by a session flag so a genuinely broken
 * build cannot turn this into a reload loop.
 */
const RELOAD_FLAG = "invictus:chunk-reload"

function isMissingChunk(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error)
  return /dynamically imported module|Importing a module script failed|ChunkLoadError|Failed to fetch/i.test(
    message
  )
}

const router = createRouter({
  history: createWebHashHistory(),
  scrollBehavior(to, _from, savedPosition) {
    // Its tabs are routes; the page itself keeps the header folded between them.
    if (to.path.startsWith("/settings/")) return false
    return new Promise((resolve) => {
      setTimeout(() => resolve(savedPosition ?? { top: 0, left: 0 }), 250)
    })
  },
  routes: [
    { path: "/", redirect: "/tournaments" },

    { path: "/teams", component: () => import("@/pages/teams/TeamsPage.vue") },
    {
      path: "/teams/compare",
      component: () => import("@/pages/team-compare/TeamComparePage.vue"),
    },
    {
      path: "/teams/ranking",
      component: () => import("@/pages/ranking/RankingPage.vue"),
    },
    { path: "/teams/:id", component: () => import("@/pages/team/TeamDetailPage.vue") },

    { path: "/players", component: () => import("@/pages/players/PlayersPage.vue") },
    {
      path: "/players/:id",
      component: () => import("@/pages/player/PlayerDetailPage.vue"),
    },

    {
      path: "/tournaments",
      component: () => import("@/pages/tournaments/TournamentsPage.vue"),
    },
    {
      path: "/tournaments/new",
      component: () => import("@/pages/create-tournament/CreateTournamentPage.vue"),
    },
    {
      path: "/tournaments/series/:name",
      component: () => import("@/pages/tournaments/TournamentSeasonsPage.vue"),
    },
    {
      path: "/tournaments/:id",
      component: () => import("@/pages/tournament/TournamentDetailPage.vue"),
    },
    {
      path: "/tournaments/:id/settings",
      component: () => import("@/pages/tournament-settings/TournamentSettingsPage.vue"),
    },
    {
      path: "/tournaments/:id/simulation",
      component: () => import("@/pages/simulation/SimulationResultsPage.vue"),
    },

    { path: "/history", component: () => import("@/pages/history/HistoryPage.vue") },
    {
      path: "/history/:name",
      component: () => import("@/pages/tournament-history/TournamentHistoryPage.vue"),
    },

    { path: "/settings", component: () => import("@/pages/settings/SettingsPage.vue") },
    {
      path: "/settings/:category(appearance|match|simulation|tournament|sound|data)",
      component: () => import("@/pages/settings/SettingsCategoryPage.vue"),
    },
    { path: "/market", component: () => import("@/pages/market/MarketPage.vue") },

    { path: "/guide", component: () => import("@/pages/guide/GuidePage.vue") },

    { path: "/:pathMatch(.*)*", component: () => import("@/pages/not-found/NotFoundPage.vue") },
  ],
})

// Edits to a tournament are saved by hand (the Save button on its page), so leaving
// the tournament — its detail, settings and simulation pages count as one — with
// unsaved changes asks first. This also covers the Android back button.
const TOURNAMENT_PATH = /^\/tournaments\/([^/]+)/
router.beforeEach(async (to, from) => {
  const id = TOURNAMENT_PATH.exec(from.path)?.[1]
  if (!id || TOURNAMENT_PATH.exec(to.path)?.[1] === id) return true
  const { useTournamentStore } = await import("@/data/tournament/store")
  if (!useTournamentStore().hasUnsaved(id)) return true
  const { showConfirm } = await import("@/shared/composables/useDialog")
  const { i18n } = await import("@/shared/i18n")
  const t = i18n.global.t
  return showConfirm(t("tournament.unsavedChanges"), {
    confirmLabel: t("tournament.leaveWithoutSaving"),
    dangerous: true,
  })
})

router.onError((error, to) => {
  if (!isMissingChunk(error)) return
  try {
    if (sessionStorage.getItem(RELOAD_FLAG)) return
    sessionStorage.setItem(RELOAD_FLAG, "1")
  } catch {
    // Private mode with storage blocked: one reload attempt is still better
    // than a navigation that silently does nothing.
  }
  // Hash history: pointing the hash at the target and reloading lands on the
  // route the user actually asked for. Assigning the hash alone would not
  // reload — a same-document hash change never does — so the reload is
  // explicit.
  location.hash = to.fullPath
  location.reload()
})

router.afterEach(() => {
  try {
    sessionStorage.removeItem(RELOAD_FLAG)
  } catch {}
})

export default router
