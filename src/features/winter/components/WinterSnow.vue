<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue"

/**
 * Light snowfall over the app in the winter season (useWinter). Each flake is a
 * six-armed crystal, drawn once into a few small sprites and then only rotated
 * and copied per frame, so a frame costs a few dozen drawImage calls. Soft
 * flakes drifting slowly look the same at 30 fps and at 1x pixel density, so
 * it draws at both, and stops altogether while the app is hidden. It never
 * takes a tap, and sits above the pages and header but under the bottom bar,
 * the nav and every overlay.
 */
const canvas = ref<HTMLCanvasElement>()

interface Flake {
  x: number
  y: number
  /** Drawn size, px. */
  size: number
  /** Fall speed, px per second. */
  vy: number
  /** Sway amplitude (px) and phase. */
  sway: number
  phase: number
  angle: number
  /** Spin, radians per second. */
  spin: number
  alpha: number
  sprite: number
}

/** Pixel size the sprites are drawn at; flakes scale them down from here. */
const SPRITE = 48
const VARIANTS = 3
/** Shortest time between drawn frames: about 30 fps. */
const FRAME_MS = 1000 / 30 - 2

let sprites: HTMLCanvasElement[] = []
let flakes: Flake[] = []
let width = 0
let height = 0
/** Kept at 1: a blurry flake is still a flake, and it is a quarter of the pixels. */
const dpr = 1
let frame = 0
let last = 0
let resizeObserver: ResizeObserver | null = null
let themeObserver: MutationObserver | null = null

/** One six-armed crystal; `variant` changes how the arms branch. */
function drawCrystal(ctx: CanvasRenderingContext2D, variant: number) {
  const r = SPRITE / 2 - 3
  ctx.save()
  ctx.translate(SPRITE / 2, SPRITE / 2)
  ctx.lineCap = "round"
  ctx.lineWidth = variant === 2 ? 3 : 2.4
  for (let arm = 0; arm < 6; arm++) {
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, -r)
    if (variant === 0) {
      // Two pairs of branches: the classic flake.
      for (const [at, len] of [
        [0.45, 0.32],
        [0.72, 0.22],
      ]) {
        ctx.moveTo(0, -r * at)
        ctx.lineTo(-r * len, -r * (at + len * 0.8))
        ctx.moveTo(0, -r * at)
        ctx.lineTo(r * len, -r * (at + len * 0.8))
      }
    } else if (variant === 1) {
      // A small chevron near the tip and a bar across the middle.
      ctx.moveTo(-r * 0.2, -r * 0.82)
      ctx.lineTo(0, -r * 0.62)
      ctx.lineTo(r * 0.2, -r * 0.82)
      ctx.moveTo(-r * 0.16, -r * 0.4)
      ctx.lineTo(r * 0.16, -r * 0.4)
    } else {
      // Plain star with one short pair of branches.
      ctx.moveTo(0, -r * 0.6)
      ctx.lineTo(-r * 0.22, -r * 0.82)
      ctx.moveTo(0, -r * 0.6)
      ctx.lineTo(r * 0.22, -r * 0.82)
    }
    ctx.stroke()
    ctx.rotate(Math.PI / 3)
  }
  ctx.beginPath()
  ctx.arc(0, 0, variant === 1 ? 3.2 : 2.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/** Redraws the sprites in the theme's snow colour. */
function buildSprites() {
  const color =
    getComputedStyle(document.documentElement).getPropertyValue("--snow").trim() || "white"
  sprites = Array.from({ length: VARIANTS }, (_, variant) => {
    const sprite = document.createElement("canvas")
    sprite.width = sprite.height = SPRITE
    const ctx = sprite.getContext("2d")!
    ctx.strokeStyle = ctx.fillStyle = color
    drawCrystal(ctx, variant)
    return sprite
  })
}

function makeFlake(anywhere: boolean): Flake {
  const size = 7 + Math.random() * 11
  return {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -size,
    size,
    // Bigger flakes are nearer, so they fall faster.
    vy: 16 + size * 3.2 + Math.random() * 10,
    sway: 6 + Math.random() * 14,
    phase: Math.random() * Math.PI * 2,
    angle: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 1.2,
    alpha: 0.5 + Math.random() * 0.45,
    sprite: Math.floor(Math.random() * VARIANTS),
  }
}

function resize() {
  const el = canvas.value
  if (!el) return
  width = window.innerWidth
  height = window.innerHeight
  el.width = Math.round(width * dpr)
  el.height = Math.round(height * dpr)
  // About one flake per 14,000 px²: ~16 on a phone, capped for big screens.
  const count = Math.min(45, Math.round((width * height) / 14000))
  while (flakes.length < count) flakes.push(makeFlake(true))
  flakes.length = count
}

function draw(now: number) {
  frame = requestAnimationFrame(draw)
  if (now - last < FRAME_MS) return
  const ctx = canvas.value?.getContext("2d")
  if (!ctx) return
  // Clamp the step so a long pause (app in the background) does not teleport the flakes.
  const dt = Math.min((now - last) / 1000, 0.05)
  last = now
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, width * dpr, height * dpr)
  for (const f of flakes) {
    f.y += f.vy * dt
    f.phase += dt * 1.2
    f.angle += f.spin * dt
    if (f.y - f.size > height) Object.assign(f, makeFlake(false))
    const x = (f.x + Math.sin(f.phase) * f.sway) * dpr
    const cos = Math.cos(f.angle) * dpr
    const sin = Math.sin(f.angle) * dpr
    ctx.setTransform(cos, sin, -sin, cos, x, f.y * dpr)
    ctx.globalAlpha = f.alpha
    ctx.drawImage(sprites[f.sprite], -f.size / 2, -f.size / 2, f.size, f.size)
  }
  ctx.globalAlpha = 1
}

onMounted(() => {
  // Moving snow is exactly what reduced motion asks to avoid: the lights stay.
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
  buildSprites()
  resize()
  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(document.documentElement)
  themeObserver = new MutationObserver(buildSprites)
  themeObserver.observe(document.documentElement, { attributeFilter: ["data-theme", "style"] })
  document.addEventListener("visibilitychange", onVisibility)
  start()
})

function start() {
  cancelAnimationFrame(frame)
  last = performance.now()
  frame = requestAnimationFrame(draw)
}

/** Hidden means nothing to see: no frames at all until the app is back. */
function onVisibility() {
  if (document.hidden) cancelAnimationFrame(frame)
  else start()
}

onUnmounted(() => {
  cancelAnimationFrame(frame)
  document.removeEventListener("visibilitychange", onVisibility)
  resizeObserver?.disconnect()
  themeObserver?.disconnect()
  flakes = []
  sprites = []
})
</script>

<template>
  <canvas ref="canvas" class="winter-snow" aria-hidden="true" />
</template>

<style scoped>
.winter-snow {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: calc(var(--z-bottom-bar) - 1);
  pointer-events: none;
}
</style>
