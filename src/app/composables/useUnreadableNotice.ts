import { showAlert } from "@/shared/composables/useDialog"
import { i18n } from "@/shared/i18n"
import { unreadableTournamentIds } from "@/data/tournament/persistence/load"

/** Ids the user has already been told about, so one bad record is not news forever. */
const TOLD_KEY = "invictus_unreadable_told"

function readTold(): string[] {
  try {
    const told: unknown = JSON.parse(localStorage.getItem(TOLD_KEY) ?? "[]")
    return Array.isArray(told) ? told.filter((id): id is string => typeof id === "string") : []
  } catch {
    return []
  }
}

/** Says once, at launch, that a tournament on this device would not open. */
export async function showUnreadableNotice(): Promise<void> {
  const ids = unreadableTournamentIds()
  const told = readTold()
  const fresh = ids.filter((id) => !told.includes(id))
  if (!fresh.length) return
  try {
    localStorage.setItem(TOLD_KEY, JSON.stringify(ids))
  } catch {
    // Without storage it is said again next time, which beats not saying it.
  }
  await showAlert(i18n.global.t("tournament.unreadable", { count: fresh.length }))
}
