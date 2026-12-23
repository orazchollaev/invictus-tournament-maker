<script setup lang="ts">
/**
 * A card of settings that stops being editable at some point: once results
 * exist, or a stage is over. Locked, it says so in place of its controls.
 */
import { Lock } from "@lucide/vue"
import { useI18n } from "vue-i18n"
import { AppCard, AppIcon } from "@/components/ui"
import LockedNote from "./LockedNote.vue"

withDefaults(defineProps<{ title?: string; locked?: boolean; lockedMessage: string }>(), {
  locked: false,
})

const { t } = useI18n()
</script>

<template>
  <AppCard variant="outlined" padding="md" :title="title">
    <template v-if="locked" #actions>
      <span class="lock-tag">
        <AppIcon :icon="Lock" size="xs" />
        {{ t("tournament.settingsPage.locked") }}
      </span>
    </template>
    <LockedNote v-if="locked" :message="lockedMessage" />
    <slot v-else />
  </AppCard>
</template>

<style scoped>
.lock-tag {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--text-muted);
  background: var(--bg);
  border: 1px solid var(--border-light);
  padding: 2px 9px;
  border-radius: var(--radius-pill);
}
</style>
