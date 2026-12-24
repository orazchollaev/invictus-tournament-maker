<script setup lang="ts">
/**
 * Mount it to make the tournament image: the full poster, the champion card or
 * the awards, in the look the user picked, captured by PosterCapture.
 */
import { computed } from "vue"
import type { Team } from "@/modules/teams/types"
import type { Tournament } from "@/modules/tournament/types"
import type { ShareImageFormat, ShareImageKind } from "@/modules/tournament/types"
import { useProStore } from "@/modules/pro/store"
import PosterCapture from "./PosterCapture.vue"
import PosterSkin from "./PosterSkin.vue"
import TournamentImage from "./TournamentImage.vue"

const props = defineProps<{
  tournament: Tournament
  teams: Team[]
  kind: ShareImageKind
  format: ShareImageFormat
}>()

const emit = defineEmits<{ done: [] }>()

// Read once: a pass that ends while the image is being made does not change it half way.
const { look } = useProStore()

const championColor = computed(
  () => props.teams.find((team) => team.id === props.tournament.winnerId)?.color
)
const filename = computed(
  () =>
    `${props.tournament.name}-S${props.tournament.season}` +
    (props.kind === "champion" ? "-champion" : props.kind === "awards" ? "-awards" : "") +
    (props.format === "story" ? "-story" : "")
)
</script>

<template>
  <PosterCapture
    :filename="filename"
    :title="tournament.name"
    :kind="`${kind}-${format}`"
    @done="emit('done')"
  >
    <PosterSkin :look="look" :team-color="championColor">
      <TournamentImage :tournament="tournament" :teams="teams" :kind="kind" :format="format" />
    </PosterSkin>
  </PosterCapture>
</template>
