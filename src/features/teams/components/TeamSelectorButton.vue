<script setup lang="ts">
import { computed } from "vue"
import { ChevronRight, Users } from "@lucide/vue"
import type { Team } from "@/domain/types/team"
import FlagCircle from "./FlagCircle.vue"

/**
 * Compact entry point to team selection: label, count and a crest preview.
 * The list itself lives in TeamSelectorFullscreenModal, opened on click.
 */
const props = defineProps<{
  teams: Team[]
  selected: string[]
  label?: string
  /** Gives the crests a line of their own, with room for more of them. */
  wide?: boolean
}>()
defineEmits<{ click: [] }>()

/** How many crests to show before collapsing the rest into "+N". */
const PREVIEW_COUNT = 5
const PREVIEW_COUNT_WIDE = 20

const selectedTeams = computed(() => {
  const byId = new Map(props.teams.map((tm) => [tm.id, tm]))
  return props.selected.map((id) => byId.get(id)).filter((tm): tm is Team => !!tm)
})
const preview = computed(() =>
  selectedTeams.value.slice(0, props.wide ? PREVIEW_COUNT_WIDE : PREVIEW_COUNT)
)
const overflow = computed(() => selectedTeams.value.length - preview.value.length)
const tooFew = computed(() => selectedTeams.value.length < 2)
</script>

<template>
  <button type="button" class="tsb" :class="{ 'tsb--wide': wide }" @click="$emit('click')">
    <span class="tsb-icon">
      <Users :size="18" />
    </span>

    <span class="tsb-text">
      <span class="tsb-label">{{ label ?? $t("tournament.create.teams") }}</span>
      <span class="tsb-summary" :class="{ 'tsb-summary--warn': tooFew && selectedTeams.length }">
        <template v-if="!selectedTeams.length">{{ $t("teamSelector.emptySelected") }}</template>
        <template v-else-if="tooFew">{{ $t("teamSelector.minTeams") }}</template>
        <template v-else>{{ $t("common.teams", { n: selectedTeams.length }) }}</template>
      </span>
    </span>

    <span v-if="preview.length" class="tsb-stack">
      <span v-for="tm in preview" :key="tm.id" class="tsb-crest">
        <img v-if="tm.image" :src="tm.image" alt="" class="tsb-crest-img" />
        <FlagCircle v-else-if="tm.flag" :code="tm.flag" :size="22" />
        <span v-else class="tsb-crest-dot" :style="{ background: tm.color }" />
      </span>
      <span v-if="overflow > 0" class="tsb-more">+{{ overflow }}</span>
    </span>

    <ChevronRight :size="16" class="tsb-chevron" />
  </button>
</template>

<style scoped>
.tsb {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  width: 100%;
  min-height: 44px;
  padding: 0;
  background: none;
  border: none;
  border-radius: 0;
  font-family: var(--font-ui);
  text-align: start;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.tsb:hover {
  background: none;
  box-shadow: none;
}
.tsb:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}
.tsb:active {
  opacity: 0.6;
}

.tsb-icon {
  display: flex;
  flex-shrink: 0;
  color: var(--text-muted);
}

.tsb-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
}
.tsb-label {
  font-size: var(--fs-base);
  font-weight: 500;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tsb-summary {
  font-size: var(--fs-sm);
  font-weight: 400;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tsb-summary--warn {
  color: var(--danger);
}

.tsb-stack {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}
.tsb-crest,
.tsb-more {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: var(--radius-pill);
  background: var(--surface);
  box-shadow: 0 0 0 2px var(--surface);
}
.tsb-crest + .tsb-crest,
.tsb-crest + .tsb-more {
  margin-inline-start: -8px;
}
.tsb-crest-img {
  width: 22px;
  height: 22px;
  object-fit: contain;
}
.tsb-crest-dot {
  width: 20px;
  height: 20px;
  border-radius: var(--radius-pill);
}
.tsb-more {
  width: auto;
  min-width: 26px;
  padding: 0 6px;
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--text-muted);
  background: color-mix(in srgb, var(--text) 10%, var(--surface));
}

.tsb--wide {
  flex-wrap: wrap;
}
.tsb--wide .tsb-stack {
  order: 1;
  flex-basis: 100%;
  flex-wrap: wrap;
  gap: var(--sp-1-5);
}
.tsb--wide .tsb-crest,
.tsb--wide .tsb-more {
  margin-inline-start: 0;
}

.tsb-chevron {
  flex-shrink: 0;
  color: var(--text-muted);
}
</style>
