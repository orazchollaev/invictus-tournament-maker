<script setup lang="ts">
/** How results split: wins, draws and losses as one bar, with the counts under it. */
import { computed } from "vue"
import { useI18n } from "vue-i18n"

const props = defineProps<{
  wins: number
  draws: number
  losses: number
  /** The bar alone, where the counts are written next to it. */
  bare?: boolean
}>()

const { t } = useI18n()

const results = computed(() => [
  { key: "win", n: props.wins, label: t("teams.detail.wins") },
  { key: "draw", n: props.draws, label: t("teams.detail.draws") },
  { key: "loss", n: props.losses, label: t("teams.detail.losses") },
])
</script>

<template>
  <div class="wdl">
    <div class="split" aria-hidden="true">
      <template v-for="r in results" :key="r.key">
        <i v-if="r.n" :class="r.key" :style="{ flex: r.n }" />
      </template>
    </div>
    <ul v-if="!bare" class="results">
      <li v-for="r in results" :key="r.key">
        <strong>{{ r.n }}</strong>
        {{ r.label }}
      </li>
    </ul>
  </div>
</template>

<style scoped>
.split {
  display: flex;
  gap: 2px;
  height: 12px;
  border-radius: var(--radius-pill);
  background: var(--fill-1);
  overflow: hidden;
}
.win {
  background: var(--success);
}
.draw {
  background: var(--draw);
}
.loss {
  background: var(--danger);
}
.results {
  display: flex;
  justify-content: space-between;
  gap: var(--sp-2);
  margin: 0;
  padding: var(--sp-2) 0 0;
  list-style: none;
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
.results strong {
  color: var(--text);
  font-variant-numeric: tabular-nums;
}
</style>
