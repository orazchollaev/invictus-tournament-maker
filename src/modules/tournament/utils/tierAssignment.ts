// modules/tournament/utils/tierAssignment.ts
//
// Splitting a field into divisions before a multi-tier league exists.
import type { Team } from "@/modules/teams/types"

/** Team id → division index, 0 at the top. */
export type TierAssignments = Record<string, number>

/** Strongest first, filled division by division. */
export function assignTiersByPower(teams: Team[], tierCount: number): TierAssignments {
  const sorted = [...teams].sort((a, b) => b.power - a.power)
  const perTier = Math.ceil(sorted.length / tierCount)
  return Object.fromEntries(
    sorted.map((team, i) => [team.id, Math.min(Math.floor(i / perTier), tierCount - 1)])
  )
}

/** The teams of each division, in the order the field lists them. */
export function groupByTier(
  teams: Team[],
  assignments: TierAssignments,
  tierCount: number
): Team[][] {
  const tiers: Team[][] = Array.from({ length: tierCount }, () => [])
  for (const team of teams) {
    tiers[Math.min(assignments[team.id] ?? 0, tierCount - 1)].push(team)
  }
  return tiers
}
