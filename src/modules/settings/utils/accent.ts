/** Paints the app in `color`, or hands the accent back to the theme when null. */
export function applyAccent(color: string | null) {
  const root = document.documentElement.style
  if (color) {
    root.setProperty("--accent", color)
    root.setProperty("--accent-hover", `color-mix(in srgb, ${color} 85%, black)`)
    root.setProperty("--accent-subtle", `color-mix(in srgb, ${color} 10%, transparent)`)
  } else {
    root.removeProperty("--accent")
    root.removeProperty("--accent-hover")
    root.removeProperty("--accent-subtle")
  }
}
