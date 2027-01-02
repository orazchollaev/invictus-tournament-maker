<script setup lang="ts">
/** A button filled with a tournament's, a team's or a dataset's colour. */
import type { ColorVars } from "@/shared/constants/tournamentColors"

defineProps<{ colors: ColorVars }>()
</script>

<template>
  <button type="button" class="tile" :style="colors"><slot /></button>
</template>

<style scoped>
.tile {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--sp-3);
  min-width: 0;
  padding: var(--sp-4);
  border: 0;
  border-radius: var(--radius-lg);
  --crest-ring: var(--t-ink);
  background: var(--t-color);
  color: var(--t-ink);
  font-size: var(--fs-sm);
  font-weight: 500;
  text-align: start;
}
.tile:hover {
  background: color-mix(in srgb, var(--t-ink) 8%, var(--t-color));
  color: var(--t-ink);
  box-shadow: none;
}
.tile:active:not(:disabled) {
  transform: scale(0.99);
}
.tile:focus-visible {
  outline: 3px solid var(--t-accent);
  outline-offset: -5px;
}
</style>
