// modules/tournament/services/schema/readers.ts
//
// Reading one value out of a stored record without trusting its type.

export type Raw = Record<string, unknown>

export function isObject(value: unknown): value is Raw {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function str(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined
}

export function num(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback
}

export function strOrNull(value: unknown): string | null {
  return typeof value === "string" ? value : null
}

export function arr(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

export function stringArray(value: unknown): string[] {
  return arr(value).filter((v): v is string => typeof v === "string")
}

export function numberRecord(value: unknown): Record<string, number> | undefined {
  if (!isObject(value)) return undefined
  const out: Record<string, number> = {}
  for (const [key, v] of Object.entries(value)) {
    if (typeof v === "number" && Number.isFinite(v)) out[key] = v
  }
  return Object.keys(out).length ? out : undefined
}
