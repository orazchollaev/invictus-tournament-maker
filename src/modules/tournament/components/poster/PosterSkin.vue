<script setup lang="ts">
/**
 * Dresses a shared image: re-points the tokens it is drawn with (poster-skins.css),
 * puts the user's photo behind it and hands their name to its footer. With the
 * standard look the image is exactly what it is without a skin.
 */
import { computed, provide } from "vue"
import type { PosterLook } from "@/modules/pro/types"
import { POSTER_SIGNATURE } from "@/modules/tournament/utils/posterSignature"

const props = defineProps<{
  look: PosterLook
  /** The team the "team" style takes its colour from. */
  teamColor?: string
}>()

provide(
  POSTER_SIGNATURE,
  computed(() => props.look.signature.trim())
)
</script>

<template>
  <div
    class="skin"
    :data-skin="look.style"
    :style="teamColor ? { '--skin-team': teamColor } : undefined"
  >
    <template v-if="look.photo">
      <img class="skin-photo" :src="look.photo" alt="" />
      <div class="skin-shade" />
    </template>
    <div class="skin-body"><slot /></div>
  </div>
</template>

<style scoped src="./poster-skins.css"></style>
<style scoped>
.skin {
  position: relative;
  width: 1080px;
  overflow: hidden;
}
.skin-photo,
.skin-shade {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.skin-photo {
  object-fit: cover;
}
/* Keeps names and scores readable over any photo. */
.skin-shade {
  background: color-mix(in srgb, var(--bg) 62%, transparent);
}
/* The skin paints the ground; the image itself lets it through. */
.skin-body {
  --bg: transparent;
  position: relative;
}
</style>
