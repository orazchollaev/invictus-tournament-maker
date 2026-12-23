// modules/market/services/sampleDatasets.ts
//
// The datasets that ship inside the app. The list is built from summaries (see
// scripts/vite-dataset-summary.ts); a dataset's own file is only fetched once
// it is picked.

export interface SampleDatasetFile {
  label: string
  description: string
  order?: number
  type: "country" | "club"
  /** Sub-section on the sample data card; unset falls under clubs/countries by `type`. */
  category?: "league" | "classic" | "ranking"
  teams: { id: string; name: string; color: string; power: number; flag?: string }[]
  /** Optional squads. Player.teamId must match an id in `teams`. */
  players?: {
    id: string
    teamId: string
    name: string
    position: "GK" | "DEF" | "MID" | "FWD"
    power: number
    number?: number
  }[]
  /** Checked by normalizeTournament when the dataset is added. */
  tournaments?: unknown[]
}

/** What the bundled-dataset list shows and searches. */
export interface SampleDataset {
  label: string
  description: string
  order?: number
  type: SampleDatasetFile["type"]
  category?: SampleDatasetFile["category"]
  teamCount: number
  hasSquads: boolean
  preview: { id: string; color: string; flag?: string }[]
  teamNames: string[]
  /** The whole file, fetched only once the dataset is picked. */
  load: () => Promise<SampleDatasetFile>
}

const summaries = import.meta.glob<Omit<SampleDataset, "load">>("@/examples/*.json", {
  eager: true,
  query: "?summary",
  import: "default",
})
const files = import.meta.glob<SampleDatasetFile>("@/examples/*.json", { import: "default" })

export const SAMPLE_DATASETS: SampleDataset[] = Object.entries(summaries)
  .map(([path, summary]) => ({ ...summary, load: files[path] }))
  .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
