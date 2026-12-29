import type { CrestSpec } from "@/domain/crest/types"

/** A team as shared through the market: display data, strength and at most a tiny crest. */
export interface MarketTeam {
  id: string
  name: string
  color: string // #RRGGBB
  power: number // 1-100
  flag?: string // ISO country code or a known flag slug
  abbr?: string // up to 7 chars
  /** Crest-builder recipe; the image is redrawn from it on download, never shipped. */
  crest?: CrestSpec
  /** Low-quality raster crest (small data-URL) for teams with an uploaded picture. */
  img?: string
}

export interface MarketPlayer {
  id: string
  teamId: string
  name: string
  position: "GK" | "DEF" | "MID" | "FWD"
  power: number // 1-99
  number?: number // 1-99
}

/**
 * The shareable dataset. Same shape as the bundled `src/examples/*.json` minus
 * `tournaments` and `order`, which only the official sets carry.
 */
export interface MarketDataset {
  label: string
  description: string
  type: "country" | "club"
  category?: "league" | "classic" | "ranking"
  teams: MarketTeam[]
  players?: MarketPlayer[]
}

/** What the list screen shows: one small Firestore document per dataset. */
export interface MarketListing {
  id: string
  label: string
  description: string
  type: MarketDataset["type"]
  category?: MarketDataset["category"]
  teamCount: number
  playerCount: number
  /** The first few teams, for their crests; empty on listings published before it existed. */
  preview: MarketTeam[]
  authorUid: string
  authorName: string
  downloads: number
  /** Epoch milliseconds; 0 while the server timestamp is still pending. */
  createdAt: number
}

/** One publisher, as the creators list shows them. */
export interface MarketCreator {
  uid: string
  name: string
  /** Datasets they currently have on the market. */
  datasets: number
  /** Every download of their datasets, all time. */
  downloads: number
}

/** A creator's downloads within one market week (see week.ts). */
export interface WeeklyTally {
  week: number
  authorUid: string
  authorName: string
  count: number
}

export interface MarketUser {
  uid: string
  name: string
}

export type ReportReason = "spam" | "copyright" | "offensive" | "other"
export type MarketSort = "new" | "popular"
