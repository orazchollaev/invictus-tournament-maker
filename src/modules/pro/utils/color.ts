/** Whether text on `hex` should be dark: a picked accent can be any colour, white included. */
export function needsDarkText(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  // Where black and white text reach the same contrast.
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179
}
