<script setup lang="ts">
/** The foot of every shared image: the user's own name when they set one, then the app's. */
import { inject } from "vue"
import { POSTER_SIGNATURE } from "@/modules/tournament/utils/posterSignature"

const signature = inject(POSTER_SIGNATURE, undefined)
</script>

<template>
  <span>
    <template v-if="signature">
      <bdi class="signature">{{ signature }}</bdi>
      ·
    </template>
    Invictus: Tournament Maker
  </span>
</template>

<style scoped>
.signature {
  font-size: 1.3em;
  font-weight: 800;
  color: var(--text);
}
</style>
