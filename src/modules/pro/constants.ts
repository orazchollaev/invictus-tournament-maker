import type { PosterLook, PosterStyle, ProTheme } from "./types"

/** In the order the picker shows them; "standard" is the free one. The looks are in poster-skins.css. */
export const POSTER_STYLES: readonly PosterStyle[] = [
  "standard",
  "gold",
  "neon",
  "stadium",
  "team",
  "retro",
  "newspaper",
  "minimal",
  "comic",
]

/** Each theme re-points the neutrals of the base it stands on; the colours are in pro-themes.css. */
export const PRO_THEMES: Record<ProTheme, "light" | "dark"> = {
  black: "dark",
  stadium: "dark",
  gold: "dark",
  pitch: "dark",
  ocean: "dark",
  retro: "light",
}

export const FREE_LOOK: Readonly<PosterLook> = { style: "standard", photo: null, signature: "" }

export const SIGNATURE_MAX = 40
