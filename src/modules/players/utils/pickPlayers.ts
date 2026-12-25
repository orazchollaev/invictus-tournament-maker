import { FREE_AGENT, type Player, type PlayerPosition } from "@/domain/types/player"

/** Where a squad picker looks: only the free-agent pool, or every other squad too. */
export type PickScope = "free" | "all"

export interface PickFilter {
  /** The squad being filled — its own players are never offered. */
  teamId: string
  scope: PickScope
  position: PlayerPosition | "all"
  query: string
}

/**
 * The players a squad picker offers, strongest first. "all" adds players
 * from other squads, so picking one moves him across; free agents still come
 * first at equal power, being the ones nobody loses.
 */
export function pickablePlayers(players: readonly Player[], filter: PickFilter): Player[] {
  const q = filter.query.trim().toLocaleLowerCase()
  return players
    .filter(
      (p) =>
        p.teamId !== filter.teamId &&
        (filter.scope === "all" || p.teamId === FREE_AGENT) &&
        (filter.position === "all" || p.position === filter.position) &&
        (!q || p.name.toLocaleLowerCase().includes(q))
    )
    .sort(
      (a, b) =>
        b.power - a.power ||
        Number(a.teamId !== FREE_AGENT) - Number(b.teamId !== FREE_AGENT) ||
        a.name.localeCompare(b.name)
    )
}
