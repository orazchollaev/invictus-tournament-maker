<script setup lang="ts">
/**
 * A team's crest on its own, no name: the uploaded image, else the flag, else
 * its short name on the team colour. For rows and headers that place the name
 * themselves; TeamBadge is the crest-plus-name pair.
 */
import { computed, ref, watch } from "vue"
import type { Team, TeamLike } from "@/domain/types/team"
import { teamColorVars } from "@/shared/constants/tournamentColors"
import { teamAbbr } from "../composables/useTeamLookup"
import { isDrawnCrest } from "../utils/imageUtils"
import FlagCircle from "./FlagCircle.vue"

const props = withDefaults(defineProps<{ team: Team | TeamLike; size?: number }>(), {
  size: 32,
})

/** Three letters is what fits the circle; under 24px not even those can be read. */
const letters = computed(() =>
  props.size < 24 ? "" : [...teamAbbr(props.team)].slice(0, 3).join("").toLocaleUpperCase()
)
const ink = computed(() => teamColorVars(props.team)["--t-ink"])

const imgError = ref(false)
watch(
  () => props.team.image,
  () => {
    imgError.value = false
  }
)
</script>

<template>
  <img
    v-if="team.image && !imgError"
    :src="team.image"
    class="crest"
    :class="{ 'crest--drawn': isDrawnCrest(team.image) }"
    :style="{ width: `${size}px`, height: `${size}px` }"
    alt=""
    @error="imgError = true"
  />
  <FlagCircle v-else-if="team.flag" :code="team.flag" :size="size" />
  <span
    v-else
    class="dot"
    aria-hidden="true"
    :style="{
      width: `${size}px`,
      height: `${size}px`,
      borderWidth: `${Math.max(2, Math.round(size / 14))}px`,
      fontSize: `${Math.round(size * 0.32)}px`,
      color: ink,
      '--dot-color': team.color || 'var(--border)',
    }"
  >
    {{ letters }}
  </span>
</template>

<style scoped>
.crest,
.dot {
  flex-shrink: 0;
  border-radius: 50%;
}

.crest {
  display: block;
  object-fit: contain;
}
.crest--drawn {
  border-radius: 0;
}

.dot {
  display: inline-grid;
  place-items: center;
  box-sizing: border-box;
  border-style: solid;
  /* A tile filled with the team's own colour asks for a ring that shows on it. */
  border-color: var(--crest-ring, color-mix(in srgb, var(--dot-color) 65%, #000));
  background: var(--dot-color);
  font-weight: 700;
  line-height: 1;
}
</style>
