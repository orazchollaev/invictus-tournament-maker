<script setup lang="ts">
import { Minus, Plus } from "@lucide/vue"
import { AppButton, AppCard, AppChip, AppIcon } from "@/shared/ui"
import TeamBadge from "@/features/teams/components/TeamBadge.vue"
import type { Team } from "@/domain/types/team"

withDefaults(
  defineProps<{
    title: string
    teams: Team[]
    /** "remove" is the roster, "add" is the pool of teams not in it. */
    action: "add" | "remove"
    emptyText: string
    /** Blocks removal once the roster is at the minimum size. */
    actionDisabled?: boolean
    actionTitle?: string
  }>(),
  { actionDisabled: false }
)

defineEmits<{ act: [teamId: string] }>()
</script>

<template>
  <AppCard variant="outlined" :title="title">
    <template #actions>
      <AppChip>{{ teams.length }}</AppChip>
    </template>

    <TransitionGroup name="team-item" tag="div" class="team-list">
      <div
        v-for="tm in teams"
        :key="tm.id"
        class="team-row"
        :class="{ 'team-row--pool': action === 'add' }"
      >
        <TeamBadge :team="tm" :size="16" class="team-name" />
        <AppButton
          icon-only
          size="xs"
          class="action-btn"
          :class="`action-btn--${action}`"
          :disabled="actionDisabled"
          :title="actionTitle"
          :aria-label="actionTitle"
          @click="$emit('act', tm.id)"
        >
          <AppIcon :icon="action === 'add' ? Plus : Minus" size="sm" />
        </AppButton>
      </div>
      <div v-if="teams.length === 0" key="__empty" class="empty-inline">{{ emptyText }}</div>
    </TransitionGroup>
  </AppCard>
</template>

<style scoped>
.team-list {
  position: relative;
  display: flex;
  flex-direction: column;
}

.team-row {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: var(--sp-2) var(--sp-4);
  border-top: 1px solid var(--border-light);
}
.team-row--pool {
  background: color-mix(in srgb, var(--surface) 60%, var(--bg));
}

.team-name {
  flex: 1;
  min-width: 0;
}

/* Hover tints by intent: removal reads as danger, adding as accent. */
.team-row .action-btn--remove:hover:not(:disabled) {
  background: color-mix(in srgb, var(--danger) 12%, transparent);
  border-color: var(--danger);
  color: var(--danger);
}

@media (max-width: 600px) {
  .team-row {
    padding: var(--sp-2) var(--sp-3);
  }
}

/* ── Row enter/leave/move ── */
.team-item-enter-active {
  transition:
    opacity var(--dur-fast) var(--ease),
    transform var(--dur-fast) var(--ease);
}
.team-item-leave-active {
  transition:
    opacity var(--dur-fast) var(--ease),
    transform var(--dur-fast) var(--ease);
  position: absolute;
  width: 100%;
}
.team-item-enter-from {
  opacity: 0;
  transform: translateY(-6px);
}
.team-item-leave-to {
  opacity: 0;
  transform: translateY(6px);
}
.team-item-move {
  transition: transform var(--dur) var(--ease);
}
</style>
