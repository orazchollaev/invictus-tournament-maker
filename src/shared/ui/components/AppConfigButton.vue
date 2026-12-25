<script setup lang="ts">
/**
 * Full-width button that opens a phase configuration modal (Group / Knockout
 * / League Configuration). Shows the section label plus a live one-line
 * summary of the values currently selected, so the user doesn't have to open
 * the modal to see what's configured. A plain list row:
 * it always sits inside a card, so it draws no box of its own.
 */
import { ChevronRight, Lock, type LucideIcon } from "@lucide/vue"

withDefaults(
  defineProps<{
    icon: LucideIcon
    label: string
    summary?: string
    locked?: boolean
  }>(),
  {
    locked: false,
  }
)

defineEmits<{ click: [] }>()
</script>

<template>
  <button type="button" class="config-btn" @click="$emit('click')">
    <span class="config-btn-icon">
      <component :is="icon" :size="18" />
    </span>

    <span class="config-btn-text">
      <span class="config-btn-label">
        {{ label }}
        <Lock v-if="locked" :size="10" class="config-btn-lock" />
      </span>
      <span v-if="summary" class="config-btn-summary">{{ summary }}</span>
    </span>

    <ChevronRight :size="16" class="config-btn-chevron" />
  </button>
</template>

<style scoped>
.config-btn {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  width: 100%;
  min-height: 52px;
  padding: var(--sp-2) 0;
  background: none;
  border: none;
  border-radius: 0;
  cursor: pointer;
  text-align: start;
  font-family: var(--font-ui);
}
.config-btn + .config-btn {
  border-top: 1px solid var(--border-light);
}

.config-btn:hover {
  background: none;
  box-shadow: none;
}

.config-btn:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

/* A press dims; nothing lifts. */
.config-btn:active {
  opacity: 0.6;
}

.config-btn-icon {
  display: flex;
  flex-shrink: 0;
  color: var(--text-muted);
}

.config-btn-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.config-btn-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--fs-base);
  font-weight: 500;
  color: var(--text);
}

.config-btn-lock {
  color: var(--text-muted);
}

.config-btn-summary {
  font-size: var(--fs-sm);
  font-weight: 400;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.config-btn-chevron {
  flex-shrink: 0;
  color: var(--text-muted);
}
</style>
