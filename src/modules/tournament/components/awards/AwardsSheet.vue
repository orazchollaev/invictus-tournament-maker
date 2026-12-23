<script setup lang="ts">
/**
 * The season's awards: opens by itself the moment a tournament finishes, and
 * from the tournament page or its history afterwards. With player reports it
 * adds the individual awards and the Team of the Tournament.
 */
import { useI18n } from "vue-i18n"
import { ImageDown } from "@lucide/vue"
import { AppButton, AppIcon, AppSheet } from "@/components/ui"
import type { Team } from "@/modules/teams/types"
import type { Tournament } from "@/modules/tournament/types"
import { useTournamentAwards } from "@/modules/tournament/composables/useTournamentAwards"
import AwardsList from "./AwardsList.vue"
import AwardsPitch from "./AwardsPitch.vue"

const props = defineProps<{
  tournament: Tournament
  teams: Team[]
  /** Hide the share button where there is no image pipeline to hand it to. */
  shareable?: boolean
}>()

const emit = defineEmits<{ close: []; share: [] }>()

const { t } = useI18n()
const { rows, pitch } = useTournamentAwards(
  () => props.tournament,
  () => props.teams
)
</script>

<template>
  <AppSheet
    :title="t('awards.title')"
    :subtitle="tournament.name"
    width="480px"
    @close="emit('close')"
  >
    <div class="as-body">
      <p class="as-season">{{ t("tournament.header.season", { n: tournament.season }) }}</p>
      <AwardsList :rows="rows" :teams="teams" />

      <section v-if="pitch.length" class="as-tot">
        <h3 class="as-heading">{{ t("awards.teamOfTournament") }}</h3>
        <AwardsPitch :slots="pitch" :teams="teams" />
      </section>
      <p v-else class="as-note">{{ t("awards.noPlayers") }}</p>
    </div>

    <template #footer>
      <div class="as-footer">
        <AppButton @click="emit('close')">{{ t("common.close") }}</AppButton>
        <AppButton v-if="shareable" variant="filled" @click="emit('share')">
          <AppIcon :icon="ImageDown" />
          {{ t("awards.share") }}
        </AppButton>
      </div>
    </template>
  </AppSheet>
</template>

<style scoped>
.as-body {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  padding: var(--sp-4);
}
.as-season {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
.as-tot {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.as-heading {
  margin: 0;
  font-size: var(--fs-md);
  font-weight: 700;
}
.as-note {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
.as-footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--sp-2);
  padding: var(--sp-2) var(--sp-4) calc(var(--sp-3) + var(--safe-bottom));
}
</style>
