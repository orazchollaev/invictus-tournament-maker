import { MARKET_LIMITS } from "./constants"
import type { MarketTeam } from "./types"
import { parseTeam } from "./validateDataset"

/** Teams a listing carries, so its row can show their crests without the payload. */
const PREVIEW_TEAMS = 3

/** A JSON string rather than a list, so firestore.rules can bound it with one size check. */
export function encodePreview(teams: readonly MarketTeam[]): string {
  return JSON.stringify(teams.slice(0, PREVIEW_TEAMS))
}

/** The preview off the network; empty when it is missing (older listings) or cannot be trusted. */
export function decodePreview(raw: unknown): MarketTeam[] {
  if (typeof raw !== "string" || raw.length > MARKET_LIMITS.maxPreviewChars) return []
  try {
    const teams: unknown = JSON.parse(raw)
    if (!Array.isArray(teams)) return []
    return teams
      .slice(0, PREVIEW_TEAMS)
      .map(parseTeam)
      .filter((team) => team !== null)
  } catch {
    return []
  }
}
