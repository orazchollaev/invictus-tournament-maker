// shared/lib/confetti.ts
//
// The one place confetti is fired from. The library's own default instance
// draws in a worker on a full-screen OffscreenCanvas laid over the whole page.
// On some Android WebViews that layer is the lead suspect for the screen going
// white for a few seconds after a draw or a final, so this instance paints on an
// ordinary canvas from the page itself.
import type { CreateTypes, Options } from "canvas-confetti"

const Z_INDEX = 9999

let instance: Promise<CreateTypes> | null = null

/** Loaded on the first win, not at launch: most sessions never fire it. */
function load(): Promise<CreateTypes> {
  instance ??= import("canvas-confetti").then(({ default: confetti }) =>
    confetti.create(undefined, { resize: true, useWorker: false })
  )
  return instance
}

/** True when the device asks for less motion; nothing is fired then. */
function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/** One burst from the middle of the screen: a finished draw. */
export async function burstConfetti(): Promise<void> {
  if (reducedMotion()) return
  const fire = await load()
  void fire({ particleCount: 90, spread: 75, origin: { y: 0.6 }, zIndex: Z_INDEX })
}

/** Streams from both edges in the winner's colour for a couple of seconds. */
export async function streamConfetti(color: string, durationMs = 2500): Promise<void> {
  if (reducedMotion()) return
  const fire = await load()
  const end = Date.now() + durationMs
  const shared: Options = {
    particleCount: 2,
    spread: 20,
    colors: [color, "#ffffff"],
    zIndex: Z_INDEX,
  }
  const frame = () => {
    void fire({ ...shared, angle: 60, origin: { x: 0, y: 0.6 } })
    void fire({ ...shared, angle: 120, origin: { x: 1, y: 0.6 } })
    if (Date.now() < end) requestAnimationFrame(frame)
  }
  frame()
}

/** Takes the canvas away at once, for leaving the screen that fired it. */
export function clearConfetti(): void {
  void instance?.then((fire) => fire.reset())
}
