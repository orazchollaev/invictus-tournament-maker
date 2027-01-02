<script setup lang="ts" generic="I extends RankedItem">
/** A ranking: the leader on a large tile in its own colour, everyone after it in a plain list. */
import type { TeamLike } from "@/domain/types/team"
import { AppCard, AppTile } from "@/shared/ui"
import { teamColorVars } from "@/shared/constants/tournamentColors"
import TeamCrest from "./TeamCrest.vue"

export interface RankedItem {
  key: string
  title: string
  sub: string
  value: string | number
  /** Whose colour and crest the line carries. */
  team: TeamLike
}

defineProps<{ items: I[]; label: string; unit: string }>()
defineEmits<{ open: [key: string] }>()
defineSlots<{ badge?: (p: { item: I; size: number }) => unknown }>()
</script>

<template>
  <div class="ranked">
    <AppTile
      v-for="item in items.slice(0, 1)"
      :key="item.key"
      :colors="teamColorVars(item.team)"
      class="leader"
      @click="$emit('open', item.key)"
    >
      <span class="label">{{ label }}</span>
      <span class="who">
        <slot name="badge" :item="item" :size="56">
          <TeamCrest :team="item.team" :size="56" />
        </slot>
        <span class="text">
          <strong>{{ item.title }}</strong>
          <span>{{ item.sub }}</span>
        </span>
        <span class="number">
          <strong>{{ item.value }}</strong>
          <span>{{ unit }}</span>
        </span>
      </span>
    </AppTile>
    <AppCard v-if="items.length > 1">
      <button
        v-for="(item, i) in items.slice(1)"
        :key="item.key"
        type="button"
        class="row"
        @click="$emit('open', item.key)"
      >
        <span class="rank">{{ i + 2 }}</span>
        <slot name="badge" :item="item" :size="36">
          <TeamCrest :team="item.team" :size="36" />
        </slot>
        <span class="text">
          <strong>{{ item.title }}</strong>
          <small>{{ item.sub }}</small>
        </span>
        <span class="value">{{ item.value }}</span>
      </button>
    </AppCard>
  </div>
</template>

<style scoped src="./list-row.css"></style>
<style scoped>
.ranked {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: var(--sp-2);
  min-width: 0;
}
.leader {
  /* A white team's tile would melt into a light page. */
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text) 10%, transparent);
}
.label {
  font-size: var(--fs-base);
  font-weight: 600;
}
.who {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}
.leader .text strong {
  display: -webkit-box;
  font-size: 22px;
  letter-spacing: -0.02em;
  line-height: 1.15;
  white-space: normal;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.number {
  display: grid;
  justify-items: end;
  gap: var(--sp-1-5);
}
.number strong {
  font-size: 48px;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.05em;
  line-height: 0.9;
}
</style>
