<script setup lang="ts">
/** A power rating on a colour: the team's own, or a player's position's. */
import { teamColorVars } from "@/shared/constants/tournamentColors"

defineProps<{ value: number; color: string }>()
</script>

<template>
  <span class="power" :style="teamColorVars({ color })">{{ value }}</span>
</template>

<style scoped>
.power {
  flex-shrink: 0;
  min-width: 40px;
  padding: var(--sp-1) var(--sp-1-5);
  border-radius: 10px;
  /* The hairline keeps a white or black team's badge visible on either theme. */
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text) 18%, transparent);
  background: var(--t-color);
  color: var(--t-ink);
  font-size: var(--fs-base);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.35;
  text-align: center;
}
</style>
