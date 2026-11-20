// modules/tournament/utils/simStages.ts
//
// Names for the knockout rounds a Monte Carlo run counts reach for. Reach is
// indexed by distance from the final (0 = final), the same way the bracket's
// per-stage leg settings are, so their labels are reused.

const STAGE_KEYS = ["final", "semiFinal", "quarterFinal", "r16", "r32", "r64"] as const

/** i18n key for a round's name, or null past the round of 64. */
export function reachStageKey(distance: number): string | null {
  const key = STAGE_KEYS[distance]
  return key ? `tournament.settingsPage.legsPerMatch.${key}` : null
}

/** A round's short name, for export headers and rounds past the named ones. */
export function reachStageShort(distance: number): string {
  if (distance === 0) return "Final"
  if (distance === 1) return "SF"
  if (distance === 2) return "QF"
  return `R${2 ** (distance + 1)}`
}

/** Distances from the first round to the final, in playing order. */
export function reachOrder(reachLength: number): number[] {
  return Array.from({ length: reachLength }, (_, i) => reachLength - 1 - i)
}

/** Average finishing place (1-based) over the runs a team has a place for. */
export function averagePosition(positions: number[]): number {
  let runs = 0
  let sum = 0
  positions.forEach((count, i) => {
    runs += count
    sum += count * (i + 1)
  })
  return runs ? sum / runs : 0
}
