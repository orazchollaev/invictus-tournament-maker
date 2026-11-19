import { readFile } from "node:fs/promises"
import type { Plugin } from "vite"

/** Teams a row previews by crest; matches PREVIEW_CRESTS in MarketBuiltinDatasets. */
const PREVIEW_TEAMS = 3

const QUERY = "?summary"

interface DatasetFile {
  label: string
  description: string
  order?: number
  type: "country" | "club"
  category?: string
  teams: { id: string; name: string; color: string; flag?: string }[]
  players?: unknown[]
}

/**
 * Serves `src/examples/*.json?summary`: only what the bundled-dataset list shows
 * and searches. The full files (teams with every field, squads, ready-made
 * tournaments) are ten times larger and only needed once a dataset is picked,
 * so the list no longer pulls all of them in when the market opens.
 */
export function datasetSummary(): Plugin {
  return {
    name: "invictus-dataset-summary",
    enforce: "pre",
    async load(id) {
      if (!id.endsWith(`.json${QUERY}`)) return null
      const file = id.slice(0, -QUERY.length)
      const data = JSON.parse(await readFile(file, "utf8")) as DatasetFile
      // A JS module: Vite's JSON plugin leaves ids with a custom query alone.
      return `export default ${JSON.stringify({
        label: data.label,
        description: data.description,
        order: data.order,
        type: data.type,
        category: data.category,
        teamCount: data.teams.length,
        hasSquads: (data.players?.length ?? 0) > 0,
        preview: data.teams
          .slice(0, PREVIEW_TEAMS)
          .map(({ id, color, flag }) => ({ id, color, flag })),
        teamNames: data.teams.map((team) => team.name),
      })}`
    },
  }
}
