<script lang="ts" setup>
const { wildcardCount } = defineProps<{
  wildcardCount: number
}>()
</script>

<template>
  <div class="legend">
    <span class="item">
      <span class="badge through" />
      {{ $t("legend.qualifies") }}
    </span>
    <span v-if="wildcardCount > 0" class="item">
      <span class="badge maybe" />
      {{ $t("legend.wildcard", { count: wildcardCount }) }}
    </span>
  </div>
</template>

<style scoped src="./rank-badge.css"></style>
<style scoped>
.legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2) var(--sp-4);
  padding: 0 var(--sp-2);
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
.item {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-1-5);
}
.item .badge {
  width: 16px;
  height: 16px;
  border-radius: 5px;
}
</style>
