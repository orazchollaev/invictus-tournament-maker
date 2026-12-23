<script setup lang="ts">
/** Why a setting can no longer be changed. */
import { Lock } from "@lucide/vue"
import { AppIcon } from "@/components/ui"

defineProps<{ message: string }>()
</script>

<template>
  <div class="locked-note">
    <AppIcon :icon="Lock" size="xs" />
    {{ message }}
  </div>
</template>

<style scoped>
.locked-note {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  font-size: var(--fs-sm);
  color: var(--text-muted);
  background: var(--bg);
  border: 1px solid var(--border-light);
  border-radius: var(--radius);
}
</style>
