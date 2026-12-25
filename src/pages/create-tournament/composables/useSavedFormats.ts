// The user's own formats, offered next to the built-in templates.
import { ref } from "vue"
import { useI18n } from "vue-i18n"
import { showAlert } from "@/shared/composables/useDialog"
import { logError } from "@/shared/composables/useAnalytics"
import { clonePhaseGraph, uid, type PortableFormat } from "@/domain"
import {
  loadSavedFormats,
  storeSavedFormats,
  type SavedFormat,
} from "@/data/tournament/savedFormats"

const formats = ref<SavedFormat[]>([])
let loading: Promise<void> | null = null

/** Read once per session; every later change goes through `replace`. */
function load(): Promise<void> {
  loading ??= loadSavedFormats()
    .then((saved) => {
      formats.value = saved
    })
    .catch((error) => {
      loading = null
      void logError("formats:load", error)
    })
  return loading
}

export function useSavedFormats() {
  const { t } = useI18n()
  void load()

  /** Shows the new list only once it is stored, so nothing vanishes on the next start. */
  async function replace(next: SavedFormat[]): Promise<boolean> {
    try {
      await storeSavedFormats(next)
      formats.value = next
      return true
    } catch (error) {
      void logError("formats:store", error)
      await showAlert(t("settings.dataManagement.storageFailed"))
      return false
    }
  }

  async function save(name: string, format: PortableFormat): Promise<boolean> {
    await load()
    const graph = clonePhaseGraph(format)
    // Picked teams belong to one library; a format has to fit any.
    for (const phase of graph.phases) delete phase.entrantIds
    const entry: SavedFormat = { id: uid(), name, teamCount: format.teamCount, ...graph }
    // The same name again is the same format, revised.
    return replace([entry, ...formats.value.filter((f) => f.name !== name)])
  }

  async function remove(id: string): Promise<boolean> {
    await load()
    return replace(formats.value.filter((f) => f.id !== id))
  }

  return { formats, save, remove }
}
