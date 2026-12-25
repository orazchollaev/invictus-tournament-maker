<script setup lang="ts">
/**
 * One eight-team cup, told over the three onboarding steps: the empty bracket,
 * the teams taking their places, then the results carrying winners to the top.
 *
 * Everything is a CSS transition keyed on the step, with the delays only on the
 * "on" state: going forward plays the sequence, swiping back undoes it at once.
 */
import { onMounted, ref } from "vue"
import { flagDataUrl } from "@/features/teams/utils/flags"

defineProps<{ step: number }>()

interface Entry {
  code: string
  /** Missing for the champion, who has no next match. */
  goals?: number
}

/** Quarter-finalists first, champion last. Neighbours in a round play each other. */
const ROUNDS: Entry[][] = [
  [
    { code: "br", goals: 2 },
    { code: "jp", goals: 0 },
    { code: "de", goals: 1 },
    { code: "tr", goals: 2 },
    { code: "fr", goals: 3 },
    { code: "ng", goals: 1 },
    { code: "es", goals: 1 },
    { code: "ar", goals: 2 },
  ],
  [
    { code: "br", goals: 2 },
    { code: "tr", goals: 1 },
    { code: "fr", goals: 0 },
    { code: "ar", goals: 1 },
  ],
  [
    { code: "br", goals: 3 },
    { code: "ar", goals: 2 },
  ],
  [{ code: "br" }],
]

const WIDTH = 320
const Y = [262, 186, 110, 32]
const RADIUS = [15, 17, 20, 28]

const xOf = (round: number, i: number) => ((i + 0.5) * WIDTH) / ROUNDS[round].length

const nodes = ROUNDS.flatMap((entries, round) =>
  entries.map((entry, i) => {
    const x = xOf(round, i)
    const y = Y[round]
    const r = RADIUS[round]
    const left = i % 2 === 0
    const rival = entries[left ? i + 1 : i - 1]
    const isLast = round === ROUNDS.length - 1
    // The bottom row has no line below it, so its goals fit under the flag;
    // higher up they go on the outer side, clear of the lines.
    const score =
      round === 0 ? { x, y: y + r + 17 } : { x: x + (left ? -1 : 1) * (r + 11), y: y + 5 }
    const parentX = isLast ? x : xOf(round + 1, Math.floor(i / 2))
    return {
      ...entry,
      key: `${round}-${i}`,
      round,
      i,
      x,
      y,
      r,
      score,
      wins: !isLast && entry.goals! > rival.goals!,
      loses: !isLast && entry.goals! < rival.goals!,
      line: isLast ? null : `M${x} ${y} V${(y + Y[round + 1]) / 2} H${parentX} V${Y[round + 1]}`,
    }
  })
)
const lines = nodes.filter((n) => n.line)

const flags = ref<Record<string, string | undefined>>({})
onMounted(async () => {
  const codes = ROUNDS[0].map((e) => e.code)
  const urls = await Promise.all(codes.map((code) => flagDataUrl(code)))
  flags.value = Object.fromEntries(codes.map((code, i) => [code, urls[i]]))
})
</script>

<template>
  <svg
    viewBox="0 0 320 300"
    class="cup"
    :class="{ 'cup--teams': step >= 1, 'cup--played': step >= 2 }"
    aria-hidden="true"
  >
    <path
      v-for="n in lines"
      :key="n.key"
      :d="n.line!"
      pathLength="1"
      class="line"
      :style="{ '--round': n.round }"
    />
    <template v-for="n in lines" :key="n.key">
      <path
        v-if="n.wins"
        :d="n.line!"
        pathLength="1"
        class="line line--won"
        :style="{ '--round': n.round }"
      />
    </template>

    <g
      v-for="n in nodes"
      :key="n.key"
      class="node"
      :class="{ 'node--entry': n.round === 0, 'node--champion': n.round === 3 }"
      :style="{ '--round': n.round, '--i': n.i }"
    >
      <!-- The gold ring sits outside the flag, or the winner would cover it. -->
      <circle :cx="n.x" :cy="n.y" :r="n.round === 3 ? n.r + 3 : n.r" class="slot" />
      <g class="team" :class="{ 'team--out': n.loses }">
        <image
          v-if="flags[n.code]"
          :href="flags[n.code]"
          :x="n.x - n.r"
          :y="n.y - n.r"
          :width="n.r * 2"
          :height="n.r * 2"
          class="flag"
        />
      </g>
      <text
        v-if="n.goals !== undefined"
        :x="n.score.x"
        :y="n.score.y"
        class="goals"
        :class="{ 'goals--won': n.wins }"
      >
        {{ n.goals }}
      </text>
    </g>
  </svg>
</template>

<style scoped>
.cup {
  /* When each round's results start; the rest of the round follows from it. */
  --round-time: 0.85s;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.line {
  fill: none;
  stroke: var(--border);
  stroke-width: 1.5;
  stroke-dasharray: 1;
  animation: draw 0.45s var(--ease) calc(var(--round) * 0.22s) backwards;
}
.line--won {
  stroke: var(--accent);
  stroke-width: 2.5;
  stroke-dashoffset: 1;
  animation: none;
}
.cup--played .line--won {
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 0.35s var(--ease) calc(var(--round) * var(--round-time) + 0.5s);
}

.slot {
  fill: var(--bg);
  stroke: var(--border);
  stroke-width: 1.5;
}
.node--champion .slot {
  stroke: var(--gold);
  stroke-width: 3;
}

/* A flag arrives from below, the way its line runs. */
.flag {
  opacity: 0;
  transform: translateY(12px);
}
.cup--teams .node--entry .flag,
.cup--played .flag {
  opacity: 1;
  transform: none;
  transition:
    opacity 0.2s var(--ease),
    transform 0.35s var(--ease);
}
.cup--teams .node--entry .flag {
  transition-delay: calc(var(--i) * 0.06s);
}
.cup--played .node:not(.node--entry) .flag {
  transition-delay: calc(var(--round) * var(--round-time) - 0.1s);
}

.cup--played .team--out {
  opacity: 0.3;
  transition: opacity 0.3s var(--ease) calc(var(--round) * var(--round-time) + 0.5s);
}

.goals {
  fill: var(--text-muted);
  font-family: var(--font);
  font-size: 14px;
  font-weight: 500;
  text-anchor: middle;
  opacity: 0;
}
.goals--won {
  fill: var(--text);
  font-weight: 700;
}
.cup--played .goals {
  opacity: 1;
  transition: opacity 0.15s linear calc(var(--round) * var(--round-time) + 0.25s);
}

@keyframes draw {
  from {
    stroke-dashoffset: 1;
  }
}

/* base.css already zeroes the durations; the staggered delays have to go too. */
@media (prefers-reduced-motion: reduce) {
  .cup * {
    animation-delay: 0s !important;
    transition-delay: 0s !important;
  }
}
</style>
