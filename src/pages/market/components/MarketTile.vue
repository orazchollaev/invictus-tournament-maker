<script setup lang="ts">
/** A dataset or player pack in a colour of its own, worked out from its name:
 * name and description over who is in it, and the download mark. */
import { Download } from "@lucide/vue"
import { AppIcon, AppTile } from "@/shared/ui"
import { tournamentColorVars } from "@/shared/constants/tournamentColors"

defineProps<{
  title: string
  description?: string
  /** Names the download beside its icon. */
  action?: string
}>()
</script>

<template>
  <AppTile :colors="tournamentColorVars({ name: title })">
    <span class="head">
      <span class="text">
        <strong>{{ title }}</strong>
        <span v-if="description" class="description">{{ description }}</span>
      </span>
      <slot name="badge" />
    </span>
    <span class="foot">
      <span class="crests" aria-hidden="true"><slot name="crests" /></span>
      <span class="meta"><slot name="meta" /></span>
      <span class="get">
        <AppIcon :icon="Download" size="md" />
        {{ action }}
      </span>
    </span>
  </AppTile>
</template>

<style scoped>
.head {
  display: flex;
  flex: 1;
  align-items: flex-start;
  gap: var(--sp-2);
}
.text {
  flex: 1;
  min-width: 0;
}
.text strong,
.description {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow-wrap: anywhere;
}
.text strong {
  font-size: var(--fs-md);
  font-weight: 700;
  letter-spacing: -0.01em;
  line-height: 1.25;
}
.description {
  margin-top: 2px;
}

.foot {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}
.crests {
  display: flex;
  flex-shrink: 0;
}
.crests :slotted(*) {
  border-radius: 50%;
  box-shadow: 0 0 0 2px var(--t-color);
}
.crests :slotted(* + *) {
  margin-inline-start: -8px;
}
.meta {
  flex: 1;
  min-width: 0;
  font-weight: 600;
  line-height: 1.3;
}
.get {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  gap: var(--sp-1);
  min-width: var(--control);
  height: var(--control);
  border-radius: var(--radius-pill);
  background: var(--t-accent);
  color: var(--t-accent-ink);
  font-weight: 600;
}
.get:not(:empty) {
  padding: 0 var(--sp-2);
}
</style>
