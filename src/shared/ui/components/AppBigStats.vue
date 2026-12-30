<script setup lang="ts">
/** Two or three headline numbers side by side, each over its name. */
defineProps<{ items: { label: string; value: string | number }[] }>()
</script>

<template>
  <dl class="big">
    <div v-for="item in items" :key="item.label" class="cell">
      <dt>{{ item.label }}</dt>
      <dd>{{ item.value }}</dd>
    </div>
  </dl>
</template>

<style scoped>
.big {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  margin: 0;
  padding: var(--sp-2) 0 var(--sp-3);
  text-align: center;
}
.cell {
  display: flex;
  flex-direction: column-reverse;
  justify-content: flex-end;
  min-width: 0;
  padding: 0 var(--sp-1);
}
dt {
  overflow-wrap: anywhere;
  font-size: var(--fs-sm);
  line-height: 1.3;
  color: var(--text-muted);
}
dd {
  margin: 0;
  font-size: var(--fs-2xl);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.03em;
  line-height: 1.2;
}
</style>
