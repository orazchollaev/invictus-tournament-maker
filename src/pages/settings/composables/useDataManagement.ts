import { toRaw } from "vue"
import { useI18n } from "vue-i18n"
import { APP_VERSION } from "@/shared/constants"
import { logError } from "@/shared/composables/useAnalytics"
import { showAlert, showConfirm } from "@/shared/composables/useDialog"
import { saveFile } from "@/shared/lib/fileShare"
import { usePlayersStore } from "@/data/players/store"
import { useTeamsStore } from "@/data/teams/store"
import {
  clearAllTournaments,
  replaceAllTournaments,
} from "@/data/tournament/persistence/replaceLibrary"
import { freezeWrites } from "@/data/tournament/persistence/saveQueue"
import { loadSavedFormats, SAVED_FORMATS_KEY } from "@/data/tournament/savedFormats"
import { useTournamentStore } from "@/data/tournament/store"
import {
  BackupError,
  buildBackup,
  knownSettings,
  packBackup,
  readBackup,
  type ParsedBackup,
} from "../utils/backup"
import { useSettingsStore } from "@/data/settings/store"

/** Storage keys of the stores the persistence plugin writes, plus the tournament meta. */
const LIBRARY_KEYS = ["teams", "tournament", "players", SAVED_FORMATS_KEY] as const

/** Backing up, restoring and clearing everything the app holds. */
export function useDataManagement() {
  const { t } = useI18n()
  const teamsStore = useTeamsStore()
  const tournamentStore = useTournamentStore()
  const playersStore = usePlayersStore()
  const settings = useSettingsStore()

  /**
   * Swaps the library on disk and reloads into it. Nothing may be written in
   * between, or the reload itself would save the old tournaments again. Resolves
   * to false when the storage refused, with the old library untouched.
   */
  async function swapLibrary(write: () => Promise<void>, beforeReload?: () => Promise<void>) {
    const unfreeze = freezeWrites()
    try {
      await write()
    } catch (error) {
      unfreeze()
      void logError("data:swap", error)
      await showAlert(t("settings.dataManagement.storageFailed"))
      return
    }
    await beforeReload?.()
    location.reload()
  }

  async function clearData() {
    const ok = await showConfirm(t("settings.dataManagement.clearAll.confirmMsg"), {
      confirmLabel: t("settings.dataManagement.clearAll.confirmLabel"),
      dangerous: true,
    })
    if (ok) await swapLibrary(() => clearAllTournaments({ remove: LIBRARY_KEYS }))
  }

  async function exportData() {
    const now = new Date()
    try {
      const { blob, extension } = await packBackup(
        buildBackup(
          {
            teams: toRaw(teamsStore.teams),
            players: toRaw(playersStore.players),
            tournaments: toRaw(tournamentStore.tournaments),
            active: tournamentStore.active,
            formats: await loadSavedFormats(),
            // Through the proxy: the raw state holds refs, which do not serialise.
            settings: { ...settings.$state },
          },
          APP_VERSION,
          now
        )
      )
      const filename = `invictus-v${APP_VERSION}-${now.toISOString().slice(0, 10)}${extension}`
      await saveFile({ blob, filename, webShare: false })
    } catch (error) {
      // Said out loud: a backup that quietly was not made is only discovered on
      // the day it is needed.
      void logError("data:export", error)
      await showAlert(t("settings.dataManagement.exportFailed"))
    }
  }

  async function restore(backup: ParsedBackup) {
    // Restoring replaces everything the app holds, and a backup picked by
    // mistake used to wipe it without a word.
    const ok = await showConfirm(t("settings.dataManagement.importConfirmMsg"), {
      confirmLabel: t("settings.dataManagement.importConfirmLabel"),
      note: backup.settings ? t("settings.dataManagement.importSettingsNote") : undefined,
      dangerous: true,
    })
    if (!ok) return

    // A section the backup does not carry has to go, not survive: old teams would
    // be orphaned against imported tournaments that never name them, and an old
    // squad against team ids that no longer exist.
    const put: [string, string][] = [["tournament", JSON.stringify({ active: backup.active })]]
    const remove: string[] = []
    if (backup.teams) put.push(["teams", JSON.stringify({ teams: backup.teams })])
    else remove.push("teams")
    if (backup.players) put.push(["players", JSON.stringify({ players: backup.players })])
    else remove.push("players")
    if (backup.formats) put.push([SAVED_FORMATS_KEY, JSON.stringify(backup.formats)])
    if (backup.settings) {
      const merged = knownSettings(backup.settings, { ...settings.$state })
      put.push(["settings", JSON.stringify(merged)])
    }

    await swapLibrary(
      () => replaceAllTournaments(backup.tournaments ?? [], { put, remove }),
      async () => {
        // Said before the reload, because after it there is nothing left to
        // explain why a tournament is missing.
        if (backup.dropped > 0) {
          await showAlert(t("settings.dataManagement.partialImport", { count: backup.dropped }))
        }
      }
    )
  }

  function importData() {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = ".json,.gz,application/json,application/gzip"
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) return
      try {
        await restore(await readBackup(new Uint8Array(await file.arrayBuffer())))
      } catch (error) {
        const newer = error instanceof BackupError && error.reason === "newer"
        await showAlert(
          t(newer ? "settings.dataManagement.newerFile" : "settings.dataManagement.invalidFile")
        )
      }
    }
    input.click()
  }

  return { clearData, exportData, importData }
}
