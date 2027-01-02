<script setup lang="ts">
/**
 * The Stats tab, now two panels: how the teams did, and how the players
 * did. This file is only the switch — each panel owns its own content, so
 * neither has to know the other exists.
 */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { AppChips } from "@/shared/ui"
import type { Tournament } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import TeamStatsPanel from "./TeamStatsPanel.vue"
import PlayerStatsPanel from "./PlayerStatsPanel.vue"

const props = defineProps<{
  tournament: Tournament
  teams: Team[]
}>()

const { t } = useI18n()

type StatsView = "teams" | "players"
const view = ref<StatsView>("teams")

const options = computed(() => [
  { value: "teams" as const, label: t("stats.teamStats") },
  { value: "players" as const, label: t("stats.playerStats") },
])
</script>

<template>
  <div class="stats-tab">
    <AppChips v-model="view" class="no-swipe" :options="options" />

    <TeamStatsPanel v-if="view === 'teams'" :tournament="props.tournament" :teams="props.teams" />
    <PlayerStatsPanel v-else :tournament="props.tournament" />
  </div>
</template>

<style scoped>
.stats-tab {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
</style>
