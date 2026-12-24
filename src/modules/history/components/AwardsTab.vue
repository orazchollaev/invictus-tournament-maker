<script setup lang="ts">
/**
 * The awards hall: every finished season, newest first. A season opens its
 * full awards sheet, and the sheet's share button makes the awards image.
 */
import { computed, defineAsyncComponent, ref } from "vue"
import { AppCard } from "@/components/ui"
import { useRevealOnScroll } from "@/composables/useRevealOnScroll"
import type { Team } from "@/modules/teams/types"
import type { ShareImageFormat, Tournament } from "@/modules/tournament/types"
import AwardsSeasonRow from "./AwardsSeasonRow.vue"

const props = defineProps<{ seasons: Tournament[]; teams: Team[] }>()

const AwardsSheet = defineAsyncComponent(
  () => import("@/modules/tournament/components/awards/AwardsSheet.vue")
)
const ShareImageSheet = defineAsyncComponent(
  () => import("@/modules/tournament/components/poster/ShareImageSheet.vue")
)
const TournamentPosterExport = defineAsyncComponent(
  () => import("@/modules/tournament/components/poster/TournamentPosterExport.vue")
)

const TournamentImage = defineAsyncComponent(
  () => import("@/modules/tournament/components/poster/TournamentImage.vue")
)

const rows = computed(() => [...props.seasons].reverse())
// Each row works out its season's awards from every match played in it.
const sentinel = ref<HTMLElement | null>(null)
const { shown } = useRevealOnScroll(sentinel, () => rows.value, 10)
const openId = ref<string | null>(null)
const open = computed(() => props.seasons.find((s) => s.id === openId.value))

const choosingFormat = ref(false)
const exporting = ref<ShareImageFormat | null>(null)
const exportSeason = ref<Tournament | null>(null)

const championColor = computed(
  () => props.teams.find((team) => team.id === exportSeason.value?.winnerId)?.color
)

function onShare() {
  exportSeason.value = open.value ?? null
  openId.value = null
  choosingFormat.value = true
}
</script>

<template>
  <AppCard>
    <AwardsSeasonRow
      v-for="season in shown"
      :key="season.id"
      :season="season"
      :teams="teams"
      @open="openId = season.id"
    />
    <div ref="sentinel" />
  </AppCard>

  <AwardsSheet
    v-if="open"
    :tournament="open"
    :teams="teams"
    shareable
    @share="onShare"
    @close="openId = null"
  />
  <ShareImageSheet
    v-if="choosingFormat"
    :kinds="['awards']"
    :team-color="championColor"
    @close="choosingFormat = false"
    @create="
      (_kind, format) => {
        choosingFormat = false
        exporting = format
      }
    "
  >
    <template #preview="{ format }">
      <TournamentImage
        v-if="exportSeason"
        :tournament="exportSeason"
        :teams="teams"
        kind="awards"
        :format="format"
      />
    </template>
  </ShareImageSheet>
  <TournamentPosterExport
    v-if="exporting && exportSeason"
    :tournament="exportSeason"
    :teams="teams"
    kind="awards"
    :format="exporting"
    @done="exporting = null"
  />
</template>
