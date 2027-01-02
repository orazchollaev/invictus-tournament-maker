<script setup lang="ts">
import { computed, ref, watch } from "vue"
import type { Team, TeamLike } from "@/domain/types/team"
import TeamNameAuto from "./TeamNameAuto.vue"
import FlagCircle from "./FlagCircle.vue"
import { useManagedTeamId } from "../composables/useManagedTeam"
import { isDrawnCrest } from "../utils/imageUtils"

const props = withDefaults(
  defineProps<{
    teamId?: string | null
    teams?: Team[]
    team?: Team | TeamLike | null
    size?: number
    reverse?: boolean
    fallback?: string
  }>(),
  { size: 16, reverse: false, fallback: "TBD" }
)
const team = computed(() => props.team ?? props.teams?.find((t) => t.id === props.teamId))
const managedTeamId = useManagedTeamId()
const isMine = computed(() => {
  const id = team.value && "id" in team.value ? team.value.id : props.teamId
  return !!id && id === managedTeamId.value
})
const dotBorderWidth = computed(() => Math.max(1, Math.round(props.size / 6)))

const imgError = ref(false)
watch(
  () => team.value?.image,
  () => {
    imgError.value = false
  }
)
</script>

<template>
  <span class="team-badge" :class="{ reverse, 'team-badge--mine': isMine }">
    <img
      v-if="team?.image && !imgError"
      :src="team.image"
      class="crest-img"
      :class="{ 'crest-img--drawn': isDrawnCrest(team.image) }"
      :style="{ width: size + 4 + 'px', height: size + 4 + 'px' }"
      alt=""
      @error="imgError = true"
    />
    <FlagCircle v-else-if="team?.flag" :code="team.flag" :size="size + 2" />
    <span
      v-else
      class="dot"
      :style="{
        '--dot-color': team?.color ?? '#ccc',
        width: size + 2 + 'px',
        height: size + 2 + 'px',
        borderWidth: dotBorderWidth + 'px',
      }"
    />
    <TeamNameAuto :team="team" :fallback="fallback" class="name" />
  </span>
</template>

<style scoped>
.team-badge {
  display: flex;
  align-items: center;
  gap: 5px;
  flex: 1;
  min-width: 0;
}
.team-badge.reverse {
  flex-direction: row-reverse;
}
.team-badge.reverse .name {
  text-align: end;
}
.dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex-shrink: 0;
  border-style: solid;
  border-color: var(--crest-ring, color-mix(in srgb, var(--dot-color) 65%, #000));
  background: var(--dot-color);
}
.crest-img {
  border-radius: 50%;
  object-fit: contain;
  display: block;
  flex-shrink: 0;
}
.crest-img--drawn {
  border-radius: 0;
}
.name {
  font-size: var(--fs-sm);
  flex: 1;
  min-width: 0;
}
/* The side the user manages, picked out wherever it appears. */
.team-badge--mine .name {
  color: var(--gold-text);
  font-weight: 700;
}
</style>
