<script setup lang="ts">
/** A run of results, each a tile in the colour of its outcome: the score over the opponent. */
import type { Outcome } from "../composables/useTeamMatchHistory"

defineProps<{
  items: { outcome: Outcome; score: string; pens?: string; opponent?: string }[]
}>()
</script>

<template>
  <ul class="form">
    <li
      v-for="(m, i) in items"
      :key="i"
      :class="m.outcome.toLowerCase()"
      :title="[m.opponent, m.score, m.pens].filter(Boolean).join(' ')"
    >
      <bdi>{{ m.score }}</bdi>
      <small v-if="m.pens">
        <bdi>{{ m.pens }}</bdi>
      </small>
      <small v-if="m.opponent" class="opponent">{{ m.opponent }}</small>
    </li>
  </ul>
</template>

<style scoped>
.form {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: var(--sp-1-5);
  margin: 0;
  padding: 0;
  list-style: none;
}
/* Mixed towards the text colour, so the light theme's white and the dark one's black both read. */
.form li {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 0;
  padding: var(--sp-2) 2px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--result) 78%, var(--text));
  color: var(--on-accent);
  font-size: var(--fs-md);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.25;
}
.w {
  --result: var(--success);
}
.d {
  --result: var(--draw);
}
.l {
  --result: var(--danger);
}
.form small {
  font-size: var(--fs-xs);
  font-weight: 500;
}
.opponent {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
