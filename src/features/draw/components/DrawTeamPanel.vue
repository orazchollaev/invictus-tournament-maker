<script setup lang="ts">
import { ref } from "vue"
import { useI18n } from "vue-i18n"
import TeamSelectorButton from "@/features/teams/components/TeamSelectorButton.vue"
import TeamSelectorFullscreenModal from "@/features/teams/components/TeamSelectorFullscreenModal.vue"
import type { Team } from "@/domain/types/team"

defineProps<{ availableTeams: Team[]; selected: string[] }>()
defineEmits<{ "update:selected": [ids: string[]] }>()

const { t } = useI18n()
const open = ref(false)
</script>

<template>
  <TeamSelectorButton
    class="team-panel-row"
    :teams="availableTeams"
    :selected="selected"
    :label="t('drawCeremony.manageTeams')"
    @click="open = true"
  />

  <TeamSelectorFullscreenModal
    v-model:open="open"
    :teams="availableTeams"
    :selected="selected"
    @update:selected="(ids) => $emit('update:selected', ids)"
  />
</template>

<style scoped>
/* Outside a card here, so the row brings its own surface. */
.team-panel-row {
  padding: var(--sp-2) var(--sp-3);
  border-radius: var(--radius);
  background: var(--fill-1);
}
</style>
