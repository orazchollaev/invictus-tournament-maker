import { useI18n } from "vue-i18n"
import { uid } from "@/engine"
import { showConfirm } from "@/composables/useDialog"
import { logEvent } from "@/composables/useAnalytics"
import { usePlayersStore } from "@/modules/players/store"
import type { PlayerPack } from "@/modules/players/utils/playerPacks"
import { useTeamsStore } from "@/modules/teams/store"
import { remapDatasetIds } from "@/modules/teams/utils/remapDataset"
import { normalizeTournament } from "@/modules/tournament/services/tournamentSchema"
import { useTournamentStore } from "@/modules/tournament/store"
import type { Tournament } from "@/modules/tournament/types"
import type { SampleDataset } from "../services/sampleDatasets"
import { useSampleDataAd } from "./useSampleDataAd"

/**
 * Rewrite every quoted occurrence of an old team id to its new one, inside a
 * dataset's own tournaments. Team ids show up all over a Tournament — group
 * standings, match sides, manager state, per-team adjustment maps — so this
 * goes through the serialized form once instead of chasing each field by
 * hand. Safe here because the map only ever holds a *dataset's own* team ids
 * (see the collision check in loadDataset), so it can't touch an unrelated
 * id that happens to share a value with something else in the tournament.
 */
function remapTeamIds<T>(value: T, idMap: Map<string, string>): T {
  if (!idMap.size) return value
  let json = JSON.stringify(value)
  for (const [oldId, newId] of idMap) {
    json = json.split(`"${oldId}"`).join(`"${newId}"`)
  }
  return JSON.parse(json)
}

/** Adding the bundled datasets and player packs to what the user already has. */
export function useSampleDatasets() {
  const { t } = useI18n()
  const teamsStore = useTeamsStore()
  const tournamentStore = useTournamentStore()
  const playersStore = usePlayersStore()
  const { nextSelectionShowsAd, onSampleDataSelected } = useSampleDataAd()

  async function loadDataset(sample: SampleDataset) {
    const willShowAd = nextSelectionShowsAd()
    const confirmMsg = willShowAd
      ? t("settings.sampleData.loadConfirmAd", { name: sample.label })
      : t("settings.sampleData.loadConfirm", { name: sample.label })
    const ok = await showConfirm(confirmMsg, {
      confirmLabel: t("settings.sampleData.loadLabel"),
    })
    if (!ok) return

    const dataset = await sample.load()
    void logEvent("select_sample_dataset", { dataset: dataset.label, type: dataset.type })

    // Datasets are added on top of whatever is already there, not swapped in
    // — a dataset's own ids are namespaced (e.g. "afc-01") so they normally
    // never collide with what is already loaded, but the same dataset can be
    // picked twice. Any id that does collide gets a fresh one so the new
    // teams, squads and tournaments never overwrite or get merged into the
    // existing ones.
    const existingIds = new Set(teamsStore.teams.map((t) => t.id))
    const {
      teams: newTeams,
      players: newPlayers,
      idMap,
    } = remapDatasetIds(dataset.teams, dataset.players ?? [], existingIds, uid)
    // Pushed straight into the live stores rather than written to idbStorage
    // and reloaded: teams/players persist themselves on mutation (the pinia
    // plugin in main.ts), and the tournament store has its own per-item
    // watcher (see modules/tournament/store/index.ts) — so this is visible
    // and saved immediately, no reload needed.
    teamsStore.teams.push(...newTeams)

    playersStore.players.push(...newPlayers)

    // Normalized like an import: a sample file is checked into the repo and
    // can fall behind the shape the app reads, and a bundled dataset that
    // breaks the launch is worse than one that loads a tournament short.
    const newTournaments = (Array.isArray(dataset.tournaments) ? dataset.tournaments : [])
      .map((entry: unknown) => normalizeTournament(entry))
      .filter((t): t is Tournament => t !== null)
      .map((t) => remapTeamIds(t, idMap))
    tournamentStore.tournaments.push(...newTournaments)

    // Every Nth dataset picked shows an interstitial — best effort.
    void onSampleDataSelected()
  }

  /** Adds a player pack as free agents — no teams, no tournaments. */
  async function loadPlayerPack(pack: PlayerPack) {
    const willShowAd = nextSelectionShowsAd()
    const params = { name: pack.label, n: pack.players.length }
    const ok = await showConfirm(
      willShowAd
        ? t("settings.sampleData.packConfirmAd", params)
        : t("settings.sampleData.packConfirm", params),
      { confirmLabel: t("settings.sampleData.loadLabel") }
    )
    if (!ok) return

    void logEvent("select_player_pack", { pack: pack.id })
    playersStore.addFreeAgents(pack.players)
    void onSampleDataSelected()
  }

  return { loadDataset, loadPlayerPack }
}
