import { useI18n } from "vue-i18n"
import { uid } from "@/domain"
import { showAlert, showConfirm } from "@/shared/composables/useDialog"
import { logError, logEvent } from "@/shared/composables/useAnalytics"
import { useTeamsStore } from "@/data/teams/store"
import { usePlayersStore } from "@/data/players/store"
import { remapDatasetIds } from "../utils/remapDataset"
import { useMarketStore } from "@/data/market/store"
import { useMarketAd } from "./useMarketAd"
import * as api from "@/data/market/marketApi"
import * as authService from "@/data/market/authService"
import { buildDataset, type PublishDraft } from "../utils/buildDataset"
import { toLocalTeam } from "../utils/toLocalTeam"
import { shrinkTeamImages } from "../utils/shrinkImage"
import type { MarketDataset, MarketListing, ReportReason } from "@/data/market/types"

/** Plugin errors carry a `code` next to the message; both help when a tester reports back. */
function describeError(e: unknown): string {
  const err = e as { code?: unknown; message?: unknown } | null
  const parts = [err?.code, err?.message].filter((p) => typeof p === "string" && p)
  return (parts.length ? parts.join(": ") : String(e)).slice(0, 200)
}

/** The user closed the account picker — not an error worth an alert. */
const wasCancelled = (e: unknown) => /cancel|popup-closed/i.test(describeError(e))

/** Firebase's own wording differs by platform; match on the code it always carries. */
const needsRecentLogin = (e: unknown) => /requires-recent-login/i.test(String(e))

export function useMarketActions() {
  const { t } = useI18n()
  const market = useMarketStore()
  const teams = useTeamsStore()
  const players = usePlayersStore()
  const { onCommunityDatasetAdded } = useMarketAd()

  /** Returns false when the user cancels sign-in or it fails. */
  async function ensureSignedIn(): Promise<boolean> {
    // A saved sign-in may still be loading; asking now would open a second login.
    await market.init()
    if (market.user) return true
    try {
      if (await market.signIn()) return true
      // Resolved without a user: should not happen, so say so instead of doing nothing.
      await showAlert(t("market.signInFailed", { detail: "no user" }))
      return false
    } catch (e) {
      if (wasCancelled(e)) return false
      void logError("market_sign_in", e)
      await showAlert(t("market.signInFailed", { detail: describeError(e) }))
      return false
    }
  }

  /**
   * Adds the previewed dataset — or only `teamIds` of it — to the user's teams,
   * with the players that belong to them.
   */
  async function download(
    listing: MarketListing,
    dataset: MarketDataset,
    teamIds: ReadonlySet<string>
  ): Promise<boolean> {
    const chosen = dataset.teams.filter((x) => teamIds.has(x.id))
    if (!chosen.length) return false
    try {
      // Added on top of what is loaded, exactly like the bundled sample sets.
      // The crest engine is loaded only when a team actually has a crest to draw.
      const renderCrest = chosen.some((x) => x.crest)
        ? (await import("@/domain/crest")).renderCrestDataUrl
        : undefined
      const local = chosen.map((x) => toLocalTeam(x, renderCrest))
      const roster = (dataset.players ?? []).filter((p) => teamIds.has(p.teamId))
      const existing = new Set(teams.teams.map((x) => x.id))
      const out = remapDatasetIds(local, roster, existing, uid)
      teams.teams.push(...out.teams)
      players.players.push(...out.players)
      if (market.user) void api.countDownload(listing, market.user)
      void logEvent("market_download", { type: dataset.type })
      // Every Nth added dataset shows an interstitial — best effort, never blocks.
      void onCommunityDatasetAdded()
      await showAlert(t("market.downloaded", { name: listing.label }))
      return true
    } catch {
      await showAlert(t("market.networkError"))
      return false
    }
  }

  async function publish(
    draft: PublishDraft,
    teamIds: string[],
    withImages: boolean
  ): Promise<boolean> {
    if (!(await ensureSignedIn()) || !market.user) return false
    const picked = teams.teams.filter((x) => teamIds.includes(x.id))
    try {
      const images = withImages ? await shrinkTeamImages(picked) : undefined
      await api.publishDataset(buildDataset(draft, picked, images), market.user)
      void logEvent("market_publish", { type: draft.type })
      await market.load(true)
      if (market.creators.length) void market.loadCreators()
      return true
    } catch (e) {
      const tooLarge = e instanceof Error && e.message === "too-large"
      await showAlert(t(tooLarge ? "market.tooLarge" : "market.publishFailed"))
      return false
    }
  }

  async function remove(listing: MarketListing): Promise<boolean> {
    const ok = await showConfirm(t("market.deleteConfirm", { name: listing.label }), {
      confirmLabel: t("market.delete"),
      dangerous: true,
    })
    if (!ok) return false
    try {
      await api.deleteDataset(listing.id, listing.authorUid)
      market.removeListing(listing.id)
      if (market.creators.length) void market.loadCreators()
      return true
    } catch {
      await showAlert(t("market.networkError"))
      return false
    }
  }

  async function report(listing: MarketListing, reason: ReportReason): Promise<boolean> {
    if (!(await ensureSignedIn()) || !market.user) return false
    try {
      await api.reportDataset(listing.id, market.user.uid, reason)
    } catch {
      // A second report from the same user is rejected by the rules; to them it still counts as sent.
    }
    await showAlert(t("market.reported"))
    return true
  }

  /** Removes the user's published datasets, then the account itself. */
  async function deleteAccount(): Promise<boolean> {
    if (!market.user) return false
    const ok = await showConfirm(t("market.deleteAccountConfirm"), {
      confirmLabel: t("market.deleteAccount"),
      dangerous: true,
    })
    if (!ok) return false
    try {
      await api.deleteMyData(market.user.uid)
      await authService.deleteAccount()
      market.user = null
      await market.load(true)
      if (market.creators.length) void market.loadCreators()
      await showAlert(t("market.accountDeleted"))
      return true
    } catch (e) {
      await showAlert(t(needsRecentLogin(e) ? "market.reauthNeeded" : "market.networkError"))
      return false
    }
  }

  return { ensureSignedIn, download, publish, remove, report, deleteAccount }
}
