/** Which places of a table go where, as the blocks the table is divided into. */

/** How a rank badge is painted. */
export type RankKind = "through" | "maybe" | "up" | "down" | "band-1" | "band-2" | "band-3"

export interface StandingsZone {
  /** 1-based, inclusive. */
  fromRank: number
  toRank: number
  /** Null for the places in between that lead nowhere. */
  kind: RankKind | null
  label: string
}

/**
 * The whole table as consecutive zones. `zones` come in order of importance:
 * where two claim a place the first wins, and the places none of them claims
 * become zones without a name.
 */
export function splitIntoZones(size: number, zones: StandingsZone[]): StandingsZone[] {
  const out: StandingsZone[] = []
  let current: StandingsZone | undefined
  for (let place = 1; place <= size; place++) {
    const zone = zones.find((z) => place >= z.fromRank && place <= z.toRank)
    const last = out[out.length - 1]
    if (last && zone === current) last.toRank = place
    else
      out.push({
        fromRank: place,
        toRank: place,
        kind: zone?.kind ?? null,
        label: zone?.label ?? "",
      })
    current = zone
  }
  return out
}
