<script setup lang="ts">
/** Named numbers one under the other, for a card's body. */
defineProps<{ items: { label: string; value: string | number }[] }>()
</script>

<template>
  <dl class="list">
    <div v-for="item in items" :key="item.label" class="row">
      <dt>{{ item.label }}</dt>
      <dd>{{ item.value }}</dd>
    </div>
  </dl>
</template>

<style scoped>
.list {
  margin: 0;
  padding-inline-start: var(--sp-3);
}
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  min-height: 44px;
  padding-inline-end: var(--sp-3);
}
.row + .row {
  border-top: 1px solid var(--border-light);
}
dt {
  font-size: var(--fs-base);
}
dd {
  margin: 0;
  font-size: var(--fs-md);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
</style>
