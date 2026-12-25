import { defineConfig } from "vite"
import vue from "@vitejs/plugin-vue"
import { fileURLToPath, URL } from "node:url"
import { datasetSummary } from "./scripts/vite-dataset-summary.ts"

/**
 * The project folder with an upper-case drive letter on Windows.
 *
 * A terminal opened by VS Code starts in `c:\…`, while Node resolves files as
 * `C:\…`. Vite takes its root from the working directory, so the two spellings
 * met inside the root-absolute flag glob (src/features/teams/utils/flags.ts) and
 * produced an import path that walked up out of the drive — the dev server then
 * failed with "Failed to resolve import …circle-flags/flags/ac.svg?raw".
 * Pinning the root to one spelling keeps every module id consistent.
 */
const root = fileURLToPath(new URL(".", import.meta.url)).replace(/^[a-z]:/, (drive) =>
  drive.toUpperCase()
)

export default defineConfig({
  root,
  plugins: [vue(), datasetSummary()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  base: "./",
  server: {
    host: true,
    port: 2008,
  },
  build: {
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      // The announcement admin panel ships as a second page of the same build,
      // served at /admin/. See src/admin/.
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        admin: fileURLToPath(new URL("./admin/index.html", import.meta.url)),
      },
    },
  },
})
