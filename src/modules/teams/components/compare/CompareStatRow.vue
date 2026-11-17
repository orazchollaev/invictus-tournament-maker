<script setup lang="ts">
/**
 * One line of the side-by-side comparison: each team's value at its own edge,
 * the stat's name between them, and a bar underneath splitting the two. The
 * side that leads is drawn in its colour; the other stays muted, so the eye
 * lands on who is ahead without reading the numbers.
 */
import { computed } from "vue"

const props = withDefaults(
  defineProps<{
    label: string
    a: number
    b: number
    /** Appended to both values, e.g. "%". */
    suffix?: string
    colorA: string
    colorB: string
  }>(),
  { suffix: "" }
)

// Both zero reads as an even split rather than an empty bar.
const shareA = computed(() => {
  const total = props.a + props.b
  return total > 0 ? (props.a / total) * 100 : 50
})
const leader = computed(() => (props.a === props.b ? null : props.a > props.b ? "a" : "b"))
</script>

<template>
  <div class="stat-row">
    <div class="line">
      <span
        class="value"
        :class="{ 'value--lead': leader === 'a' }"
        :style="leader === 'a' ? { color: colorA } : undefined"
      >
        {{ a }}{{ suffix }}
      </span>
      <span class="label">{{ label }}</span>
      <!-- Side B's colour is a translucent grey, too faint to mark a lead with;
           its lead reads in the full text colour instead. -->
      <span class="value value--end" :class="{ 'value--lead': leader === 'b' }">
        {{ b }}{{ suffix }}
      </span>
    </div>
    <div class="bar">
      <span class="bar-a" :style="{ width: shareA + '%', background: colorA }" />
      <span class="bar-b" :style="{ background: colorB }" />
    </div>
  </div>
</template>

<style scoped>
.stat-row {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  padding: var(--sp-2) var(--sp-3);
  border-bottom: 1px solid var(--border-light);
}
.stat-row:last-child {
  border-bottom: none;
}

.line {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr) 64px;
  align-items: baseline;
  gap: var(--sp-2);
}

.value {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--fs-base);
  font-weight: 500;
  color: var(--text-muted);
}
.value--end {
  text-align: end;
}
.value--lead {
  font-weight: 700;
  color: var(--text);
}

.label {
  text-align: center;
  font-size: var(--fs-xs);
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bar {
  display: flex;
  height: 4px;
  gap: 2px;
  border-radius: 2px;
  overflow: hidden;
}
.bar-a {
  transition: width 0.3s ease;
}
.bar-b {
  flex: 1;
}
</style>
