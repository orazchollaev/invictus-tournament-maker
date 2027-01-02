<script setup lang="ts" generic="I extends PodiumItem">
/** The best three in their own colours, the leader in the middle and tallest. */
import type { TeamLike } from "@/domain/types/team"
import { AppTile } from "@/shared/ui"
import { teamColorVars } from "@/shared/constants/tournamentColors"
import TeamCrest from "./TeamCrest.vue"

export interface PodiumItem {
  key: string
  team: TeamLike
  value: string | number
  sub?: string
}

/** Best first. */
defineProps<{
  items: I[]
  /** The step whose details are open under the podium, where steps have any. */
  expanded?: string | null
}>()
defineEmits<{ pick: [key: string] }>()
defineSlots<{ value?: (p: { item: I }) => unknown }>()
</script>

<template>
  <div class="podium">
    <!-- In rank order for the keyboard and a screen reader; CSS puts the leader in the middle. -->
    <AppTile
      v-for="(item, i) in items"
      :key="item.key"
      :colors="teamColorVars(item.team)"
      class="step"
      :class="`step--${i + 1}`"
      :aria-expanded="expanded === undefined ? undefined : expanded === item.key"
      @click="$emit('pick', item.key)"
    >
      <span>{{ i + 1 }}.</span>
      <TeamCrest :team="item.team" :size="i ? 42 : 52" />
      <span class="name">{{ item.team.name }}</span>
      <strong>
        <slot name="value" :item="item">{{ item.value }}</slot>
      </strong>
      <span v-if="item.sub">{{ item.sub }}</span>
    </AppTile>
  </div>
</template>

<style scoped>
.podium {
  display: grid;
  grid-template-columns: 1fr 1.15fr 1fr;
  align-items: end;
  gap: var(--sp-2);
}
.step {
  align-items: center;
  justify-content: flex-end;
  gap: var(--sp-1-5);
  padding: var(--sp-3) var(--sp-1-5);
  /* A white team's step would melt into a light page. */
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text) 10%, transparent);
  font-weight: 600;
  text-align: center;
}
.step--1 {
  order: 2;
  min-height: 216px;
}
.step--2 {
  order: 1;
  min-height: 180px;
}
.step--3 {
  order: 3;
  min-height: 164px;
}
.name {
  display: -webkit-box;
  max-width: 100%;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow-wrap: anywhere;
  line-height: 1.2;
}
.step strong {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-1-5);
  font-size: var(--fs-lg);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.1;
}
</style>
