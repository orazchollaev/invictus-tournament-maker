<script setup lang="ts">
/**
 * One on/off option: its label, an optional hint under it, and the switch. The
 * whole row takes the tap; the switch itself is what the keyboard and a screen
 * reader land on.
 */
import AppToggle from "./AppToggle.vue"

defineProps<{ label: string; hint?: string }>()

const model = defineModel<boolean>({ required: true })
</script>

<template>
  <div class="form-option form-option--clickable" @click="model = !model">
    <div class="form-option-text">
      <span class="form-option-label">{{ label }}</span>
      <span v-if="hint" class="form-option-hint">{{ hint }}</span>
    </div>
    <AppToggle v-model="model" :aria-label="label" @click.stop />
  </div>
</template>
