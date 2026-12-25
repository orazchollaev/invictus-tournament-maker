<script setup lang="ts">
/** One finished season in the awards hall: its champion and headline individual awards. */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { ChevronRight } from "@lucide/vue"
import { AppChip, AppIcon } from "@/shared/ui"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import TeamBadge from "@/features/teams/components/TeamBadge.vue"
import { useTournamentAwards } from "@/features/awards/composables/useTournamentAwards"

const props = defineProps<{ season: Tournament; teams: Team[] }>()
const emit = defineEmits<{ open: [] }>()

const { t } = useI18n()
const { rows } = useTournamentAwards(
  () => props.season,
  () => props.teams
)

/** The player awards when there are any, else the team ones after the title. */
const highlights = computed(() => {
  const players = rows.value.filter((r) => r.playerName)
  return (players.length ? players : rows.value.filter((r) => r.key !== "champion")).slice(0, 2)
})
</script>

<template>
  <button type="button" class="asr" @click="emit('open')">
    <AppChip square>S{{ season.season }}</AppChip>
    <span class="asr-body">
      <TeamBadge v-if="season.winnerId" :team-id="season.winnerId" :teams="teams" />
      <span class="asr-highlights">
        <span v-for="h in highlights" :key="h.key" class="asr-highlight">
          <AppIcon :icon="h.icon" size="xs" />
          <bdi>{{ h.playerName ?? teams.find((tm) => tm.id === h.teamId)?.name }}</bdi>
          <bdi class="asr-detail">{{ h.detail }}</bdi>
        </span>
      </span>
    </span>
    <AppIcon :icon="ChevronRight" size="sm" class="asr-chevron" :aria-label="t('awards.view')" />
  </button>
</template>

<style scoped>
.asr {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  width: 100%;
  padding: var(--sp-2) var(--sp-3);
  background: none;
  border: none;
  border-top: 1px solid var(--border-light);
  color: var(--text);
  font: inherit;
  text-align: start;
  cursor: pointer;
}
.asr:first-child {
  border-top: none;
}
.asr:hover {
  background: var(--bg-hover);
}
.asr-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  font-weight: 600;
}
.asr-highlights {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-1) var(--sp-3);
  font-weight: 400;
  font-size: var(--fs-xs);
  color: var(--text-muted);
}
.asr-highlight {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-1);
  min-width: 0;
}
.asr-detail {
  opacity: 0.8;
}
.asr-chevron {
  flex-shrink: 0;
  color: var(--text-muted);
}
/* Points the way the page reads. */
:dir(rtl) .asr-chevron {
  transform: scaleX(-1);
}
</style>
