<script setup lang="ts">
import { ref } from "vue"
import { useI18n } from "vue-i18n"
import { AppModal } from "@/shared/ui"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import ManualDraw from "@/features/draw/components/ManualDraw.vue"
import GroupDraw from "@/features/draw/components/GroupDraw.vue"
import LinkedEntrantsNote from "./LinkedEntrantsNote.vue"

/** The next season drawn by hand: into groups or into a bracket, as the format has it. */
defineProps<{
  tournament: Tournament
  allTeams: Team[]
  /** The field the season starts from. */
  teams: Team[]
}>()

const emit = defineEmits<{
  confirm: [orderedIds: string[]]
  quickDraw: [seeded: boolean]
  close: []
}>()

const { t } = useI18n()
const modal = ref<InstanceType<typeof AppModal> | null>(null)

function confirm(orderedIds: string[]) {
  modal.value?.close(() => emit("confirm", orderedIds))
}
</script>

<template>
  <AppModal
    ref="modal"
    :title="`${t('tournament.newSeason')} — ${tournament.name}`"
    :width="tournament.format === 'group+bracket' ? 'min(680px, calc(100vw - 32px))' : undefined"
    @close="emit('close')"
  >
    <LinkedEntrantsNote
      v-if="tournament.links?.length"
      class="season-links"
      :tournament="tournament"
      :teams="allTeams"
    />
    <GroupDraw
      v-if="tournament.format === 'group+bracket'"
      :teams="teams"
      :group-count="tournament.groups?.length ?? 2"
      @confirm="confirm"
      @cancel="modal?.close()"
      @quick-draw="(seeded: boolean) => emit('quickDraw', seeded)"
    />
    <ManualDraw v-else :teams="teams" @confirm="confirm" @cancel="modal?.close()" />
  </AppModal>
</template>

<style scoped>
.season-links {
  margin-bottom: var(--sp-3);
}
</style>
