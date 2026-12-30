import { bestContrast } from "@/domain/crest/color"

/** A tournament's colour, and the one that stands out on it (progress bar, champion). */
export interface TournamentColor {
  color: string
  accent: string
}

export const TOURNAMENT_COLORS: TournamentColor[] = [
  { color: "#c42e25", accent: "#ffd84d" },
  { color: "#1f4e9e", accent: "#ffb3a1" },
  { color: "#6d2a5f", accent: "#ffc94a" },
  { color: "#f3b81f", accent: "#1b1b1b" },
  { color: "#23452f", accent: "#f4b0c8" },
  { color: "#b8440f", accent: "#ffe39a" },
  { color: "#8fcbe6", accent: "#1d2f57" },
  { color: "#0b7264", accent: "#ffc65c" },
  { color: "#14213d", accent: "#fca311" },
  { color: "#7b1e3a", accent: "#f7c6d0" },
  { color: "#4b2e83", accent: "#b7e36a" },
  { color: "#0f5f7c", accent: "#ffe08a" },
  { color: "#ef7a2e", accent: "#2b1a55" },
  { color: "#e8a0bf", accent: "#4a1236" },
  { color: "#b9d532", accent: "#1c3b2a" },
  { color: "#3a3a3c", accent: "#ff8a5c" },
  { color: "#5a3a22", accent: "#f2c894" },
  { color: "#d7c9a7", accent: "#7a2318" },
  { color: "#2a7547", accent: "#fff0a8" },
  { color: "#4f5fc4", accent: "#ffe3f0" },
]

const DARK = "#1b1b1b"
const HEX = /^#[0-9a-f]{6}$/i
const inkOn = (color: string) => bestContrast(color, ["#ffffff", DARK])

/** What a tournament stores: its colour, and after a slash the second one when that was picked too. */
const STORED = /^(#[0-9a-f]{6})(?:\/(#[0-9a-f]{6}))?$/i

/** The colours picked for a tournament, or a fixed pair worked out from its name. */
export function tournamentColor(t: { name: string; color?: string }): TournamentColor {
  const [, color, accent] = STORED.exec(t.color ?? "") ?? []
  if (color) {
    const preset = TOURNAMENT_COLORS.find((c) => c.color === color)
    return { color, accent: accent ?? preset?.accent ?? inkOn(color) }
  }
  let hash = 0
  for (const char of t.name) hash = (hash * 31 + char.codePointAt(0)!) >>> 0
  return TOURNAMENT_COLORS[hash % TOURNAMENT_COLORS.length]
}

/** The pair in the form a tournament stores. */
export function storedColor({ color, accent }: TournamentColor): string {
  return `${color}/${accent}`
}

/** A colour as CSS variables, with text that reads on it. */
function colorVars({ color, accent }: TournamentColor) {
  return {
    "--t-color": color,
    "--t-ink": inkOn(color),
    "--t-accent": accent,
    "--t-accent-ink": inkOn(accent),
  }
}
export type ColorVars = ReturnType<typeof colorVars>

export function tournamentColorVars(t: { name: string; color?: string }): ColorVars {
  return colorVars(tournamentColor(t))
}

/** A team's own colour the same way; the app's green when it has none that parses. */
export function teamColorVars(team?: { color: string }): ColorVars {
  const color = team?.color.trim() ?? ""
  if (!HEX.test(color)) return colorVars(tournamentColor({ name: "", color: "#0b7264" }))
  return colorVars({ color, accent: inkOn(color) })
}
