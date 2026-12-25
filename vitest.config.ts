import { defineConfig } from "vitest/config"
import vue from "@vitejs/plugin-vue"
import { fileURLToPath, URL } from "node:url"
import { datasetSummary } from "./scripts/vite-dataset-summary.ts"

export default defineConfig({
  plugins: [vue(), datasetSummary()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@tests": fileURLToPath(new URL("./tests", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // The statistical suites play hundreds of matches per case and sit near the 5s
    // default once the pool is running several files at once, which made them fail
    // by timeout rather than by assertion.
    testTimeout: 30000,
  },
})
