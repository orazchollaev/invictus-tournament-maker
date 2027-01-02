<script setup lang="ts">
/** One finished season in the awards hall: its champion's tile with the headline awards on it. */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { ChevronRight } from "@lucide/vue"
import { AppIcon, AppTile } from "@/shared/ui"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import { teamColorVars } from "@/shared/constants/tournamentColors"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import { useTournamentAwards } from "@/features/awards/composables/useTournamentAwards"

const props = defineProps<{ season: Tournament; teams: Team[] }>()
const emit = defineEmits<{ open: [] }>()

const { t } = useI18n()
const { rows } = useTournamentAwards(
  () => props.season,
  () => props.teams
)

const champion = computed(() => props.teams.find((team) => team.id === props.season.winnerId))

/** The player awards when there are any, else the team ones after the title. */
const highlights = computed(() => {
  const players = rows.value.filter((r) => r.playerName)
  return (players.length ? players : rows.value.filter((r) => r.key !== "champion")).slice(0, 2)
})
</script>

<template>
  <AppTile :colors="teamColorVars(champion)" class="season" @click="emit('open')">
    <span class="top">
      {{ t("history.stats.season", { n: season.season }) }}
      <AppIcon :icon="ChevronRight" size="lg" class="chevron" :aria-label="t('awards.view')" />
    </span>
    <span v-if="champion" class="who">
      <TeamCrest :team="champion" :size="48" />
      <span class="text">
        {{ t("history.table.champion") }}
        <strong>{{ champion.name }}</strong>
      </span>
    </span>
    <span class="highlights">
      <span v-for="h in highlights" :key="h.key" class="highlight">
        <AppIcon :icon="h.icon" size="md" />
        <bdi>{{ h.playerName ?? teams.find((tm) => tm.id === h.teamId)?.name }}</bdi>
        <bdi>{{ h.detail }}</bdi>
      </span>
    </span>
  </AppTile>
</template>

<style scoped>
.season {
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text) 10%, transparent);
}
.top {
  display: flex;
  justify-content: space-between;
  font-size: var(--fs-base);
  font-weight: 600;
}
.who {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}
.text {
  display: grid;
  min-width: 0;
}
.text strong {
  overflow: hidden;
  font-size: 22px;
  letter-spacing: -0.02em;
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.highlights {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-1) var(--sp-4);
  font-size: var(--fs-base);
}
.highlight {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-1-5);
  min-width: 0;
}
/* Points the way the page reads. */
:dir(rtl) .chevron {
  transform: scaleX(-1);
}
</style>
