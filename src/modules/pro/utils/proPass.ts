import type { PosterLook } from "../types"

/**
 * Whether a pass is running. A clock set back to before the pass was earned
 * ends it, so winding the phone back does not stretch 24 hours into a week.
 */
export function passActive(now: number, grantedAt: number, until: number): boolean {
  return grantedAt > 0 && now >= grantedAt && now < until
}

/** Time left as h:mm, rounded up so a running pass never reads 0:00. */
export function formatRemaining(ms: number): string {
  const minutes = Math.max(0, Math.ceil(ms / 60_000))
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`
}

/** Whether a look uses anything beyond the free image. */
export function lookNeedsPro(look: PosterLook): boolean {
  return look.style !== "standard" || !!look.photo || !!look.signature.trim()
}
