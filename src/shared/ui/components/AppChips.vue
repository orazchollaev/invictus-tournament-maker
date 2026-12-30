<script setup lang="ts" generic="T extends string">
/** A list's quick filter: one line of pills that scrolls sideways, one of them always on. */
defineProps<{ options: { value: T; label: string }[]; label?: string }>()
const model = defineModel<T>({ required: true })
</script>

<template>
  <div class="chips" role="group" :aria-label="label">
    <button
      v-for="opt in options"
      :key="opt.value"
      type="button"
      class="chip"
      :aria-pressed="model === opt.value"
      @click="model = opt.value"
    >
      {{ opt.label }}
    </button>
  </div>
</template>

<style scoped>
.chips {
  display: flex;
  gap: var(--sp-1-5);
  overflow-x: auto;
  scrollbar-width: none;
}
.chips::-webkit-scrollbar {
  display: none;
}
.chip,
.chip:hover {
  flex: none;
  height: var(--control);
  padding: 0 var(--sp-3);
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--fill-1);
  box-shadow: none;
  color: var(--text);
  white-space: nowrap;
}
.chip[aria-pressed="true"] {
  background: var(--text);
  color: var(--bg);
}
.chip:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}
</style>
