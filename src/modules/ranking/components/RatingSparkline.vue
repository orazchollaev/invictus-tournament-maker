<script setup lang="ts">
/** A rating's recent path as a tiny line, rising to the reading direction's end. */
import { computed } from "vue"

const props = withDefaults(defineProps<{ values: number[]; width?: number; height?: number }>(), {
  width: 64,
  height: 20,
})

const points = computed(() => {
  const v = props.values
  if (v.length < 2) return ""
  const min = Math.min(...v)
  const max = Math.max(...v)
  const span = max - min || 1
  const step = props.width / (v.length - 1)
  return v
    .map(
      (x, i) =>
        `${(i * step).toFixed(1)},${(props.height - ((x - min) / span) * props.height).toFixed(1)}`
    )
    .join(" ")
})

const rising = computed(() => {
  const v = props.values
  return v.length > 1 && v[v.length - 1] >= v[0]
})
</script>

<template>
  <svg
    v-if="points"
    class="spark"
    :class="rising ? 'spark--up' : 'spark--down'"
    :width="width"
    :height="height"
    :viewBox="`0 0 ${width} ${height}`"
    aria-hidden="true"
  >
    <polyline :points="points" fill="none" stroke-width="1.5" stroke-linejoin="round" />
  </svg>
</template>

<style scoped>
.spark {
  flex-shrink: 0;
  overflow: visible;
}
/* Time runs the way the page reads. */
:dir(rtl) .spark {
  transform: scaleX(-1);
}
.spark--up polyline {
  stroke: var(--success);
}
.spark--down polyline {
  stroke: var(--danger);
}
</style>
