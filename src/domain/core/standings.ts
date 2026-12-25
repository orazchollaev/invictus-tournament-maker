import type { GroupStanding } from "@/domain/types/tournament"

/** A table row before a match has been played. */
export function blankStanding(teamId: string): GroupStanding {
  return { teamId, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, pts: 0 }
}
