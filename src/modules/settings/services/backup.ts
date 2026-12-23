// modules/settings/services/backup.ts
//
// The backup file: what goes in it, how it is packed, and how one is read back.
// No stores and no dialogs, so every shape a backup has ever had can be tested
// as plain data.
//
// Format 1 (4.5): `v`, `app` and `at` describe the file, `s` carries the
// settings and `f` the saved formats. Files without a `v` are format 0; theirs hold the library alone, and
// the oldest of them spell the section names out.
import type { Player } from "@/modules/players/types"
import type { Team } from "@/modules/teams/types"
import { parseSavedFormats, type SavedFormat } from "@/modules/tournament/services/savedFormats"
import { normalizeTournament } from "@/modules/tournament/services/tournamentSchema"
import type { Tournament } from "@/modules/tournament/types"
import { gzipCompress, gzipDecompress, isGzip } from "@/lib/gzip"

/**
 * Raise this when a backup is written that an older app would misread, and teach
 * parseBackup the previous format in the same change.
 */
export const BACKUP_FORMAT = 1

export interface BackupContents {
  teams: Team[]
  players: Player[]
  tournaments: Tournament[]
  active: string | null
  formats: SavedFormat[]
  settings: Record<string, unknown>
}

export interface ParsedBackup {
  format: number
  /** Null for a section the file does not carry. */
  teams: Team[] | null
  players: Player[] | null
  tournaments: Tournament[] | null
  active: string | null
  /** Null in a file from before formats could be saved. */
  formats: SavedFormat[] | null
  settings: Record<string, unknown> | null
  /** Tournaments the file holds that could not be read. */
  dropped: number
}

/** `invalid`: not a backup at all. `newer`: made by a version this one cannot read. */
export class BackupError extends Error {
  constructor(readonly reason: "invalid" | "newer") {
    super(`backup: ${reason}`)
    this.name = "BackupError"
  }
}

type Section = Record<string, unknown>

function isObject(value: unknown): value is Section {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function buildBackup(contents: BackupContents, appVersion: string, now: Date): string {
  // Short section keys: a long tournament history is written out in full here.
  return JSON.stringify({
    v: BACKUP_FORMAT,
    app: appVersion,
    at: now.toISOString(),
    t: { teams: contents.teams },
    tm: { tournaments: contents.tournaments, active: contents.active },
    p: { players: contents.players },
    f: contents.formats,
    s: contents.settings,
  })
}

/** Gzipped where the runtime can: crests are images, so a plain file gets big fast. */
export async function packBackup(json: string): Promise<{ blob: Blob; extension: string }> {
  if (typeof CompressionStream === "undefined") {
    return { blob: new Blob([json], { type: "application/json" }), extension: ".json" }
  }
  return {
    blob: new Blob([await gzipCompress(json)], { type: "application/gzip" }),
    extension: ".json.gz",
  }
}

export async function readBackup(bytes: Uint8Array): Promise<ParsedBackup> {
  let text: string
  try {
    text = isGzip(bytes) ? await gzipDecompress(bytes) : new TextDecoder().decode(bytes)
  } catch {
    throw new BackupError("invalid")
  }
  return parseBackup(text)
}

export function parseBackup(text: string): ParsedBackup {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new BackupError("invalid")
  }
  if (!isObject(raw)) throw new BackupError("invalid")
  const format = typeof raw.v === "number" ? raw.v : 0
  if (format > BACKUP_FORMAT) throw new BackupError("newer")

  const teams = raw.t ?? raw.teams
  const players = raw.p ?? raw.players
  const library = raw.tm ?? raw.tournament
  if (teams === undefined && players === undefined && library === undefined) {
    throw new BackupError("invalid")
  }

  const result: ParsedBackup = {
    format,
    teams: records<Team>(teams, "teams"),
    players: records<Player>(players, "players"),
    tournaments: null,
    active: null,
    formats: raw.f === undefined ? null : parseSavedFormats(raw.f),
    settings: isObject(raw.s) ? raw.s : null,
    dropped: 0,
  }

  if (library !== undefined) {
    // Checked rather than cast. A backup can be hand-edited, can come from an
    // older build, or can simply not hold an array here. Normalizing repairs
    // what can be repaired and counts what cannot, so the user is told.
    const entries =
      isObject(library) && Array.isArray(library.tournaments) ? library.tournaments : []
    const tournaments = entries
      .map((entry) => normalizeTournament(entry))
      .filter((t): t is Tournament => t !== null)
    result.tournaments = tournaments
    result.dropped = entries.length - tournaments.length
    // An active id pointing at a tournament that did not survive leaves the app
    // opening on nothing.
    const active = isObject(library) ? library.active : null
    if (tournaments.some((t) => t.id === active)) result.active = active as string
  }
  return result
}

/** A section's list, keeping the entries that at least have an id to go by. */
function records<T extends { id: string }>(section: unknown, key: string): T[] | null {
  if (section === undefined) return null
  const list = isObject(section) ? section[key] : undefined
  if (!Array.isArray(list)) throw new BackupError("invalid")
  return list.filter((entry): entry is T => isObject(entry) && typeof entry.id === "string")
}

/**
 * The settings of a backup that this version knows, each of the same kind as the
 * current value. Anything else is left at what it is now: a setting that is gone,
 * or that changed its shape since, must not reach the store.
 */
export function knownSettings(
  saved: Record<string, unknown>,
  current: Record<string, unknown>
): Record<string, unknown> {
  const merged = { ...current }
  for (const [key, value] of Object.entries(saved)) {
    if (!(key in current)) continue
    const now = current[key]
    // The accent colour is the one setting that is null until it is chosen.
    const fits =
      now === null || value === null
        ? key === "primaryColor" && (value === null || typeof value === "string")
        : typeof value === typeof now && Array.isArray(value) === Array.isArray(now)
    if (fits) merged[key] = value
  }
  return merged
}
