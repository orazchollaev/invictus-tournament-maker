<script setup lang="ts">
/** A card of settings under a small heading. */
import type { SettingItem } from "../utils/settingsIndex"
import SettingRow from "./SettingRow.vue"

defineProps<{
  items: SettingItem[]
  title?: string
  /** The setting to point out, by id. */
  highlighted?: unknown
}>()
</script>

<template>
  <section class="settings-card">
    <slot name="title">
      <h2 v-if="title" class="title">{{ title }}</h2>
    </slot>
    <SettingRow
      v-for="item in items"
      :key="item.id"
      :data-setting="item.id"
      :item="item"
      :highlighted="highlighted === item.id"
    />
  </section>
</template>

<style scoped>
.settings-card {
  margin-top: var(--sp-3);
  overflow: hidden;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  background: var(--surface);
}
.title {
  margin: 0;
  padding: var(--sp-3) var(--sp-4) 0;
  font-size: var(--fs-sm);
  font-weight: 600;
  color: var(--text-muted);
}
</style>
