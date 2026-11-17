import type { FaceConfig } from "@/lib/faces"

export type PlayerPosition = "GK" | "DEF" | "MID" | "FWD"

/** `Player.teamId` of a player who belongs to no team: a free agent, such as
 *  one loaded from a player pack and not yet picked into a squad. */
export const FREE_AGENT = ""

export interface Player {
  id: string
  teamId: string // FREE_AGENT when the player has no team
  name: string
  position: PlayerPosition
  power: number // 1-99
  number?: number // shirt number, 1-99
  image?: string // custom photo: remote URL or data-URL
  face?: FaceConfig // drawn face (facesjs); shown when there is no photo
}

export const PLAYER_POSITIONS: PlayerPosition[] = ["GK", "DEF", "MID", "FWD"]
