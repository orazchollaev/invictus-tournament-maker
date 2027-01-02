export type PosterStyle =
  "standard" | "gold" | "neon" | "retro" | "newspaper" | "stadium" | "minimal" | "comic" | "team"

export type ProTheme = "black" | "stadium" | "gold" | "pitch" | "ocean" | "retro"

export type ProFont = "nunito" | "montserrat" | "roboto-slab"

/** How a shared image is dressed. The standard look with no extras is free. */
export interface PosterLook {
  style: PosterStyle
  /** Data URL of the user's own background, drawn behind the image. */
  photo: string | null
  /** The user's name or channel, printed at the foot. */
  signature: string
}
