<script setup lang="ts">
import { computed, defineAsyncComponent, ref, watch } from "vue"
import type { Team } from "@/modules/teams/types"
import type { DetailSheet } from "@/modules/tournament/composables/useDetailSheets"
import type { ShareImageFormat, ShareImageKind, Tournament } from "@/modules/tournament/types"

const props = defineProps<{ tournament: Tournament; teams: Team[] }>()
const emit = defineEmits<{ managerPicked: [] }>()
/** Everything the header's menu opens over the tournament page. Each loads on its first tap. */
const AwardsSheet = defineAsyncComponent(() => import("../awards/AwardsSheet.vue"))
const FixtureCalendarSheet = defineAsyncComponent(
  () => import("../fixture/FixtureCalendarSheet.vue")
)
const ManagerTeamPickerModal = defineAsyncComponent(
  () => import("../manager/ManagerTeamPickerModal.vue")
)
const MonteCarloSheet = defineAsyncComponent(() => import("./MonteCarloSheet.vue"))
const ShareImageSheet = defineAsyncComponent(() => import("../poster/ShareImageSheet.vue"))
const TournamentPosterExport = defineAsyncComponent(
  () => import("../poster/TournamentPosterExport.vue")
)
const TournamentImage = defineAsyncComponent(() => import("../poster/TournamentImage.vue"))
const TransfersSheet = defineAsyncComponent(() => import("../transfers/TransfersSheet.vue"))

const sheet = defineModel<DetailSheet | null>("sheet", { required: true })
/** On while the picked image is being drawn, after its sheet has closed. */
const sharingImage = defineModel<boolean>("sharingImage", { required: true })

/** The kind the share sheet opens on: the awards image when asked from the awards sheet. */
const initialKind = ref<ShareImageKind>()
const shareKind = ref<ShareImageKind>("poster")
const shareFormat = ref<ShareImageFormat>("standard")

const championColor = computed(
  () => props.teams.find((team) => team.id === props.tournament.winnerId)?.color
)

watch(sheet, (open) => {
  if (open !== "share") initialKind.value = undefined
})

function shareAwards() {
  initialKind.value = "awards"
  sheet.value = "share"
}

function createImage(kind: ShareImageKind, format: ShareImageFormat) {
  shareKind.value = kind
  shareFormat.value = format
  sheet.value = null
  sharingImage.value = true
}

function onManagerConfirmed() {
  sheet.value = null
  emit("managerPicked")
}
</script>

<template>
  <AwardsSheet
    v-if="sheet === 'awards'"
    :tournament="tournament"
    :teams="teams"
    shareable
    @share="shareAwards"
    @close="sheet = null"
  />

  <FixtureCalendarSheet
    v-else-if="sheet === 'calendar'"
    :tournament="tournament"
    :teams="teams"
    @close="sheet = null"
  />

  <TransfersSheet
    v-else-if="sheet === 'transfers' && tournament.transfers?.length"
    :deals="tournament.transfers"
    :teams="teams"
    @close="sheet = null"
  />

  <ShareImageSheet
    v-else-if="sheet === 'share'"
    :kinds="['poster', 'champion', 'awards']"
    :disabled-kinds="tournament.winnerId ? [] : ['champion', 'awards']"
    :initial-kind="initialKind"
    :team-color="championColor"
    @close="sheet = null"
    @create="createImage"
  >
    <template #preview="{ kind, format }">
      <TournamentImage :tournament="tournament" :teams="teams" :kind="kind" :format="format" />
    </template>
  </ShareImageSheet>

  <MonteCarloSheet
    v-else-if="sheet === 'prediction'"
    :tournament="tournament"
    @close="sheet = null"
  />

  <ManagerTeamPickerModal
    v-else-if="sheet === 'managerPicker'"
    :tournament-id="tournament.id"
    @confirmed="onManagerConfirmed"
    @close="sheet = null"
  />

  <TournamentPosterExport
    v-if="sharingImage"
    :tournament="tournament"
    :teams="teams"
    :kind="shareKind"
    :format="shareFormat"
    @done="sharingImage = false"
  />
</template>
