export function signed(n: number): string {
  const r = Math.round(n)
  return r > 0 ? `+${r}` : `${r}`
}
