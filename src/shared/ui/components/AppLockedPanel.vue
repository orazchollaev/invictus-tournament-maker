<script setup lang="ts">
/** A tab with nothing in it yet: what it waits for, and a way to get there. */
import type { Component } from "vue"
import { Lock } from "@lucide/vue"

withDefaults(defineProps<{ text: string; icon?: Component; action?: string }>(), {
  icon: () => Lock,
  action: "",
})
defineEmits<{ action: [] }>()
</script>

<template>
  <div class="lock">
    <span class="mark">
      <component :is="icon" :size="28" aria-hidden="true" />
    </span>
    <p>{{ text }}</p>
    <button v-if="action" type="button" class="go" @click="$emit('action')">{{ action }}</button>
  </div>
</template>

<style scoped>
.lock {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: var(--sp-4);
  min-height: min(100%, 300px);
  padding: var(--sp-7) var(--sp-5);
  text-align: center;
}
.mark {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--t-color, var(--accent));
  color: var(--t-ink, var(--on-accent));
}
p {
  max-width: 34ch;
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  line-height: 1.35;
}
.go,
.go:hover {
  height: var(--control-lg);
  padding: 0 var(--sp-5);
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--t-color, var(--accent));
  box-shadow: none;
  color: var(--t-ink, var(--on-accent));
  font-size: var(--fs-base);
}
.go:focus-visible {
  outline: 2px solid var(--text);
  outline-offset: 2px;
}
</style>
