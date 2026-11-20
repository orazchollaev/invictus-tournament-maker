<script setup lang="ts">
/**
 * A 1080×1920 (9:16) frame for Shorts, Reels and TikTok. Its content is laid
 * out at full width, then scaled down to fit the height when it is taller,
 * so a long table still lands whole on one vertical image.
 */
import { onMounted, ref } from "vue"

const WIDTH = 1080
const HEIGHT = 1920

const inner = ref<HTMLElement | null>(null)
const scale = ref(1)

onMounted(() => {
  const h = inner.value?.scrollHeight ?? 0
  if (h > HEIGHT) scale.value = HEIGHT / h
})
</script>

<template>
  <div class="story" :style="{ width: `${WIDTH}px`, height: `${HEIGHT}px` }">
    <div
      ref="inner"
      class="story-inner"
      :style="{ width: `${WIDTH}px`, transform: `scale(${scale})` }"
    >
      <slot />
    </div>
  </div>
</template>

<style scoped>
.story {
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden;
  background: var(--bg);
}
.story-inner {
  flex-shrink: 0;
  transform-origin: center center;
}
</style>
