<script setup lang="ts">
/**
 * Mount it to make the tournament image: the full poster or the champion
 * card, standard or as a 9:16 story, captured by PosterCapture.
 */
import { computed } from "vue"
import type { Team } from "@/modules/teams/types"
import type { Tournament } from "@/modules/tournament/types"
import type { ShareImageFormat, ShareImageKind } from "@/modules/tournament/types"
import PosterCapture from "./PosterCapture.vue"
import PosterStoryFrame from "./PosterStoryFrame.vue"
import TournamentPoster from "./TournamentPoster.vue"
import ChampionPoster from "./ChampionPoster.vue"
import AwardsPoster from "./AwardsPoster.vue"

const props = defineProps<{
  tournament: Tournament
  teams: Team[]
  kind: ShareImageKind
  format: ShareImageFormat
}>()

const emit = defineEmits<{ done: [] }>()

const story = computed(() => props.format === "story")
const champion = computed(() =>
  props.tournament.winnerId
    ? props.teams.find((team) => team.id === props.tournament.winnerId)
    : undefined
)
const filename = computed(
  () =>
    `${props.tournament.name}-S${props.tournament.season}` +
    (props.kind === "champion" ? "-champion" : props.kind === "awards" ? "-awards" : "") +
    (story.value ? "-story" : "")
)
</script>

<template>
  <PosterCapture
    :filename="filename"
    :title="tournament.name"
    :kind="`${kind}-${format}`"
    @done="emit('done')"
  >
    <ChampionPoster
      v-if="kind === 'champion' && champion"
      :tournament="tournament"
      :champion="champion"
      :story="story"
    />
    <template v-else-if="kind === 'awards'">
      <PosterStoryFrame v-if="story">
        <AwardsPoster :tournament="tournament" :teams="teams" />
      </PosterStoryFrame>
      <AwardsPoster v-else :tournament="tournament" :teams="teams" />
    </template>
    <PosterStoryFrame v-else-if="story">
      <TournamentPoster :tournament="tournament" :teams="teams" story />
    </PosterStoryFrame>
    <TournamentPoster v-else :tournament="tournament" :teams="teams" />
  </PosterCapture>
</template>
