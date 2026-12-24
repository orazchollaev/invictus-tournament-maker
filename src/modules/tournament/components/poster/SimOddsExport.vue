<script setup lang="ts">
/** Mount it to make the Monte Carlo odds image, standard square or a 9:16 story. */
import type { Team } from "@/modules/teams/types"
import type { ShareImageFormat, Tournament } from "@/modules/tournament/types"
import { useProStore } from "@/modules/pro/store"
import PosterCapture from "./PosterCapture.vue"
import PosterSkin from "./PosterSkin.vue"
import SimOddsPoster from "./SimOddsPoster.vue"

defineProps<{
  tournament: Tournament
  stats: { teamId: string; wins: number }[]
  runs: number
  teamById: (id: string) => Team | undefined
  format: ShareImageFormat
}>()

const emit = defineEmits<{ done: [] }>()

const { look } = useProStore()
</script>

<template>
  <PosterCapture
    :filename="`${tournament.name}-S${tournament.season}-odds${format === 'story' ? '-story' : ''}`"
    :title="tournament.name"
    :kind="`odds-${format}`"
    @done="emit('done')"
  >
    <PosterSkin :look="look" :team-color="teamById(stats[0]?.teamId)?.color">
      <SimOddsPoster
        :tournament="tournament"
        :stats="stats"
        :runs="runs"
        :team-by-id="teamById"
        :story="format === 'story'"
      />
    </PosterSkin>
  </PosterCapture>
</template>
