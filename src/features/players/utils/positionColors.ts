import type { PlayerPosition } from "@/domain/types/player"

/** What a player's power is drawn on, so a list reads by position at a glance. */
export const POSITION_COLORS: Record<PlayerPosition, string> = {
  GK: "#b8440f",
  DEF: "#1f4e9e",
  MID: "#0b7264",
  FWD: "#c42e25",
}
