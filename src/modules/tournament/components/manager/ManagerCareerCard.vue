<script setup lang="ts">
/**
 * The seasons the user has managed in this competition, this one included.
 * Hidden until there is a past season to look back on.
 */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppCard, AppChip } from "@/components/ui"
import { TeamBadge } from "@/modules/teams/components"
import { useTeamsStore } from "@/modules/teams/store"
import { useTournamentStore } from "@/modules/tournament/store"
import { useManagerStatusChips } from "@/modules/tournament/composables/useManagerStatusChips"
import { useRawTournament } from "@/modules/tournament/composables/useRawTournament"
import { careerTotals, managerCareer } from "@/modules/tournament/utils/managerCareer"
import type { Tournament } from "@/modules/tournament/types"

const props = defineProps<{ tournament: Tournament }>()

const { t } = useI18n()
const store = useTournamentStore()
const teamsStore = useTeamsStore()
const rawOf = useRawTournament()
const chipsFor = useManagerStatusChips()

const seasons = computed(() => {
  const { name } = props.tournament
  return managerCareer(store.tournaments.filter((x) => x.name === name).map(rawOf), name)
})
const totals = computed(() => careerTotals(seasons.value))

const rows = computed(() =>
  seasons.value.map((s) => ({
    ...s,
    team: teamsStore.teams.find((tm) => tm.id === s.teamId),
    chips: chipsFor(s.status),
  }))
)
</script>

<template>
  <AppCard v-if="rows.length > 1" padding="md">
    <template #title>{{ t("manager.career.title") }}</template>
    <template #actions>
      <AppChip v-if="totals.titles" size="xs" square variant="gold">🏆 {{ totals.titles }}</AppChip>
    </template>

    <p class="mc-totals">
      {{
        t("manager.career.totals", {
          seasons: rows.length,
          won: totals.won,
          drawn: totals.drawn,
          lost: totals.lost,
        })
      }}
    </p>

    <ul class="mc-list">
      <li v-for="row in rows" :key="row.tournamentId">
        <RouterLink class="mc-row" :to="`/tournaments/${row.tournamentId}`">
          <span class="mc-season">{{ t("tournament.header.season", { n: row.season }) }}</span>
          <TeamBadge :team="row.team" :size="16" class="mc-team" />
          <span class="mc-chips">
            <AppChip
              v-for="chip in row.chips"
              :key="chip.label"
              square
              size="xs"
              :variant="chip.variant"
            >
              {{ chip.label }}
            </AppChip>
          </span>
          <bdi class="mc-record">{{ row.won }}-{{ row.drawn }}-{{ row.lost }}</bdi>
        </RouterLink>
      </li>
    </ul>
  </AppCard>
</template>

<style scoped>
.mc-totals {
  margin: 0 0 var(--sp-2);
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
.mc-list {
  margin: 0;
  padding: 0;
  list-style: none;
}
.mc-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: var(--sp-1) var(--sp-3);
  align-items: center;
  padding: var(--sp-2) 0;
  border-top: 1px solid var(--border-light);
  color: inherit;
  text-decoration: none;
}
.mc-season {
  font-size: var(--fs-sm);
  font-weight: 700;
}
.mc-team {
  min-width: 0;
  font-size: var(--fs-sm);
}
.mc-chips {
  grid-row: 2;
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-1);
}
.mc-record {
  font-size: var(--fs-sm);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
</style>
