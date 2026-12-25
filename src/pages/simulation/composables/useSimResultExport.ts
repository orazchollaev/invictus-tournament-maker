import { useI18n } from "vue-i18n"
import { showAlert } from "@/shared/composables/useDialog"
import { saveFile } from "@/shared/lib/fileShare"
import {
  buildCsv,
  buildJsonPayload,
  simExportFilename,
  type SimExportContext,
} from "../utils/simExport"

/** Saves the simulation table as JSON or CSV (the share sheet on Android). */
export function useSimResultExport(getContext: () => SimExportContext | null) {
  const { t } = useI18n()

  // Through saveFile, not a download link: a link does nothing in the Android
  // WebView, so on the phone the export used to silently go nowhere.
  async function save(content: string, type: string, filename: string) {
    try {
      await saveFile({ blob: new Blob([content], { type }), filename })
    } catch {
      await showAlert(t("common.fileFailed"))
    }
  }

  function saveJSON() {
    const ctx = getContext()
    if (!ctx) return
    const json = JSON.stringify(buildJsonPayload(ctx), null, 2)
    void save(json, "application/json", `${simExportFilename(ctx)}.json`)
  }

  function saveCSV() {
    const ctx = getContext()
    if (!ctx) return
    void save(buildCsv(ctx), "text/csv", `${simExportFilename(ctx)}.csv`)
  }

  return { saveJSON, saveCSV }
}
