<script setup lang="ts">
/**
 * One line of the side-by-side comparison: each team's value at its own edge,
 * the stat's name between them, and a bar underneath splitting the two in the
 * colour of the team that leads, whose number is the heavier one too. The other
 * half stays grey: two red teams would otherwise read as one long bar.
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
</script>

<template>
  <div class="stat-row">
    <div class="line">
      <span class="value" :class="{ 'value--lead': a >= b }">{{ a }}{{ suffix }}</span>
      <span class="label">{{ label }}</span>
      <span class="value value--end" :class="{ 'value--lead': b >= a }">{{ b }}{{ suffix }}</span>
    </div>
    <div class="bar" aria-hidden="true">
      <span
        class="bar-a"
        :style="{ width: shareA + '%', background: a >= b ? colorA : undefined }"
      />
      <span class="bar-b" :style="{ background: b >= a ? colorB : undefined }" />
    </div>
  </div>
</template>

<style scoped>
.stat-row {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1-5);
  padding: var(--sp-3);
}
.stat-row + .stat-row {
  border-top: 1px solid var(--border-light);
}

.line {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr) 64px;
  align-items: baseline;
  gap: var(--sp-2);
}

.value {
  font-variant-numeric: tabular-nums;
  font-size: var(--fs-md);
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
  font-size: var(--fs-sm);
  color: var(--text-muted);
}

.bar {
  display: flex;
  height: 8px;
  gap: 3px;
}
.bar span {
  border-radius: 4px;
  background: var(--fill-2);
  /* Keeps a white or black kit's half visible on the card. */
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text) 22%, transparent);
}
.bar-a {
  transition: width 0.3s ease;
}
.bar-b {
  flex: 1;
}
</style>
