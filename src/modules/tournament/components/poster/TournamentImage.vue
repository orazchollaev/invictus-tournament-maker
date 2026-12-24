<script setup lang="ts">
/** One of a tournament's shareable images, standard or as a 9:16 story: the full poster, the champion card or the awards. */
import { computed } from "vue"
import type { Team } from "@/modules/teams/types"
import type { ShareImageFormat, ShareImageKind, Tournament } from "@/modules/tournament/types"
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

const story = computed(() => props.format === "story")
const champion = computed(() =>
  props.tournament.winnerId
    ? props.teams.find((team) => team.id === props.tournament.winnerId)
    : undefined
)
</script>

<template>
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
</template>
