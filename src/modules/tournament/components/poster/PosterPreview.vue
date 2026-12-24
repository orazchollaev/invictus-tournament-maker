<script setup lang="ts">
/**
 * The image as it will be made, scaled down. Images are laid out 1080px wide, so
 * this draws the real one and shrinks it; a long poster shows its top part.
 */
import { computed, onMounted, onUnmounted, ref } from "vue"
import type { PosterLook } from "@/modules/pro/types"
import PosterSkin from "./PosterSkin.vue"

defineProps<{ look: PosterLook; teamColor?: string }>()

const IMAGE_WIDTH = 1080
const STORY_HEIGHT = 1920
const BOX_HEIGHT = 260

const inner = ref<HTMLElement | null>(null)
const height = ref(IMAGE_WIDTH)
let observer: ResizeObserver | undefined

onMounted(() => {
  const el = inner.value
  if (!el) return
  // Layout size: the scale below does not change it, so this cannot loop.
  observer = new ResizeObserver(() => (height.value = el.offsetHeight || IMAGE_WIDTH))
  observer.observe(el)
})
onUnmounted(() => observer?.disconnect())

// Whole up to a story's height; anything longer keeps that scale and is cut at the foot.
const scale = computed(
  () => BOX_HEIGHT / Math.min(Math.max(height.value, IMAGE_WIDTH), STORY_HEIGHT)
)
const box = computed(() => ({
  width: `${IMAGE_WIDTH * scale.value}px`,
  height: `${Math.min(BOX_HEIGHT, height.value * scale.value)}px`,
}))
</script>

<template>
  <div class="preview" :style="box" aria-hidden="true" inert>
    <div ref="inner" class="preview-inner" :style="{ transform: `scale(${scale})` }">
      <PosterSkin :look="look" :team-color="teamColor"><slot /></PosterSkin>
    </div>
  </div>
</template>

<style scoped>
.preview {
  position: relative;
  margin: 0 auto;
  overflow: hidden;
  border-radius: var(--radius);
  box-shadow: 0 0 0 1px var(--border-light);
}
.preview-inner {
  position: absolute;
  top: 0;
  left: 0;
  width: 1080px;
  transform-origin: top left;
}
</style>
