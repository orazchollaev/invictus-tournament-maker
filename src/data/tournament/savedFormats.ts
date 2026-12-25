// data/tournament/savedFormats.ts
//
// Formats the user saved from the phase editor, kept under one key of their own.
import { get, set } from "idb-keyval"
import type { PortableFormat } from "@/domain"
import { normalizePhaseGraph } from "@/data/tournament/schema/phases"

export const SAVED_FORMATS_KEY = "saved-formats"

export interface SavedFormat extends PortableFormat {
  id: string
  name: string
}

/**
 * The usable entries of a stored or imported list. The shape is checked by the
 * same code that reads a tournament's phases back, so a format that would crash
 * the editor never reaches it.
 */
export function parseSavedFormats(value: unknown): SavedFormat[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((entry) => {
    if (typeof entry !== "object" || entry === null) return []
    const { id, name, teamCount } = entry as Partial<SavedFormat>
    if (typeof id !== "string" || typeof name !== "string") return []
    if (typeof teamCount !== "number" || !(teamCount >= 2)) return []
    const { phases, phaseEdges } = normalizePhaseGraph(entry as Record<string, unknown>)
    if (!phases?.length) return []
    return [{ id, name, teamCount, phases, phaseEdges: phaseEdges ?? [] }]
  })
}

export async function loadSavedFormats(): Promise<SavedFormat[]> {
  const stored = await get<string>(SAVED_FORMATS_KEY)
  if (!stored) return []
  try {
    return parseSavedFormats(JSON.parse(stored))
  } catch {
    return []
  }
}

/** Rejects when the storage refuses the write. */
export function storeSavedFormats(formats: SavedFormat[]): Promise<void> {
  return set(SAVED_FORMATS_KEY, JSON.stringify(formats))
}
