import { validateSwissConfig } from "@/domain"

/**
 * Picks a Swiss shape that is actually buildable for this many teams,
 * preferring the Champions League defaults (8 opponents, 4 pots) and stepping
 * down from there. Without this, selecting Swiss with, say, 10 teams would
 * leave the form in an invalid state the user has to go and fix by hand.
 * Null when no shape fits.
 */
export function pickSwissDefaults(teamCount: number): { opponents: number; pots: number } | null {
  for (let opponents = Math.min(8, teamCount - 1); opponents >= 2; opponents--) {
    for (const pots of [4, 3, 2, 1]) {
      if (!validateSwissConfig(teamCount, opponents, pots).length) return { opponents, pots }
    }
  }
  return null
}
