import type { PlayerPosition } from "@/domain/types/player"

/**
 * A bundled set of players with no team. Loading one adds them as free
 * agents, to be picked into squads from a team's Squad card — unlike a
 * dataset, which brings its teams along.
 */
export interface PlayerPack {
  id: string
  label: string
  description: string
  order: number
  players: { name: string; position: PlayerPosition; power: number; number: number }[]
}

const globbed = import.meta.glob<PlayerPack>("@/examples/player-packs/*.json", {
  eager: true,
  import: "default",
})

export const PLAYER_PACKS: PlayerPack[] = Object.values(globbed).sort((a, b) => a.order - b.order)
