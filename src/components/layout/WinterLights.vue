<script setup lang="ts">
/**
 * A string of Christmas lights across the top of the screen, just under the
 * status bar, in the winter season (useWinter): a wire sagging between hooks
 * with a bulb under each sag. The twinkle is opacity only, staggered per bulb,
 * so it stays cheap to paint. It never takes a tap.
 */
// One bulb every ~40px of the launch width: about 9 on a phone.
const BULBS = Math.min(36, Math.max(7, Math.round(window.innerWidth / 40)))

/** The wire: one shallow sag per bulb, in a viewBox the SVG stretches to the bar's width. */
const wire = Array.from(
  { length: BULBS },
  (_, i) => `M${i * 20} 1 Q${i * 20 + 10} 9 ${i * 20 + 20} 1`
).join(" ")
</script>

<template>
  <span class="lights" aria-hidden="true">
    <svg class="lights-wire" :viewBox="`0 0 ${BULBS * 20} 10`" preserveAspectRatio="none">
      <path :d="wire" />
    </svg>
    <span
      v-for="i in BULBS"
      :key="i"
      class="lights-bulb"
      :style="{ left: `${((i - 0.5) / BULBS) * 100}%` }"
    />
  </span>
</template>

<style scoped>
.lights {
  position: fixed;
  top: var(--safe-top);
  left: var(--safe-left);
  right: var(--safe-right);
  height: 18px;
  z-index: calc(var(--z-bottom-bar) - 1);
  pointer-events: none;
}

.lights-wire {
  position: absolute;
  inset: 0 0 auto;
  width: 100%;
  height: 10px;
  overflow: visible;
}
.lights-wire path {
  fill: none;
  stroke: var(--xmas-wire);
  stroke-width: 1.5;
  vector-effect: non-scaling-stroke;
}

/* Hangs from the bottom of its sag (y = 5 of the 10px wire). */
.lights-bulb {
  --bulb: var(--xmas-red);
  position: absolute;
  top: 5px;
  width: 7px;
  height: 10px;
  margin-left: -3.5px;
  border-radius: 50% 50% 45% 45% / 40% 40% 60% 60%;
  background: var(--bulb);
  box-shadow: 0 0 6px 1px color-mix(in srgb, var(--bulb) 70%, transparent);
  animation: twinkle 2.4s ease-in-out infinite;
}
/* The socket the bulb screws into. */
.lights-bulb::before {
  content: "";
  position: absolute;
  top: -2px;
  left: 1.5px;
  width: 4px;
  height: 3px;
  border-radius: 1px;
  background: var(--xmas-wire);
}

.lights-bulb:nth-of-type(4n + 2) {
  --bulb: var(--xmas-gold);
  animation-delay: -0.6s;
}
.lights-bulb:nth-of-type(4n + 3) {
  --bulb: var(--xmas-green);
  animation-delay: -1.2s;
}
.lights-bulb:nth-of-type(4n) {
  --bulb: var(--xmas-blue);
  animation-delay: -1.8s;
}

@keyframes twinkle {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.45;
  }
}

@media (prefers-reduced-motion: reduce) {
  .lights-bulb {
    animation: none;
  }
}
</style>
