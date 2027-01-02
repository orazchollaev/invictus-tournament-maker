<script setup lang="ts">
import { useI18n } from "vue-i18n"
import { X } from "@lucide/vue"
import TeamBadge from "@/features/teams/components/TeamBadge.vue"
import type { DrawItem } from "../utils/types"

withDefaults(
  defineProps<{
    item: DrawItem
    size?: number
    removable?: boolean
    armed?: boolean
  }>(),
  { size: 18, removable: false, armed: false }
)

const emit = defineEmits<{ remove: []; click: [] }>()

const { t } = useI18n()
</script>

<template>
  <!-- Not a <button>: it is dragged as a whole and holds the remove button. -->
  <div
    class="dc-chip"
    :class="{ 'dc-chip--armed': armed }"
    role="button"
    tabindex="0"
    :aria-pressed="armed"
    @click="emit('click')"
    @keydown.enter.self="emit('click')"
    @keydown.space.self.prevent="emit('click')"
  >
    <TeamBadge :team="item.team" :size="size" class="dc-name" />
    <span v-if="item.subLabel" class="dc-sub">{{ item.subLabel }}</span>
    <button
      v-if="removable"
      class="dc-remove"
      type="button"
      :aria-label="`${t('common.remove')}: ${item.team.name}`"
      @click.stop="emit('remove')"
    >
      <X :size="14" />
    </button>
  </div>
</template>

<style scoped>
.dc-chip {
  display: flex;
  align-items: center;
  gap: var(--sp-1-5);
  min-width: 0;
  min-height: 40px;
  padding: 0 var(--sp-3) 0 var(--sp-2);
  border-radius: var(--radius-pill);
  background: var(--fill-1);
  font-weight: 600;
  cursor: grab;
  touch-action: manipulation;
  user-select: none;
}
.dc-chip:active {
  cursor: grabbing;
}
.dc-chip--armed {
  --text-muted: currentColor;
  background: var(--accent);
  color: var(--on-accent);
}
.dc-name {
  font-size: var(--fs-sm);
  min-width: 0;
}
.dc-sub {
  font-size: var(--fs-xs);
  color: var(--text-muted);
  flex-shrink: 0;
  white-space: nowrap;
}
.dc-remove {
  position: relative;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  margin-inline: auto calc(-1 * var(--sp-1-5));
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--text-muted);
}
.dc-remove:hover {
  color: var(--text);
}
</style>
