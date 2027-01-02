<script setup lang="ts">
/**
 * The seasons the user has managed in this competition, this one included.
 * Hidden until there is a past season to look back on.
 */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppCard, AppChip } from "@/shared/ui"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import { useTeamsStore } from "@/data/teams/store"
import { useTournamentStore } from "@/data/tournament/store"
import { useManagerStatusChips } from "../composables/useManagerStatusChips"
import { useRawTournament } from "@/data/tournament/useRawTournament"
import { careerTotals, managerCareer } from "@/domain/manager/managerCareer"
import type { Tournament } from "@/domain/types/tournament"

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
          <TeamCrest v-if="row.team" :team="row.team" :size="36" />
          <span class="mc-text">
            <strong>{{ t("tournament.header.season", { n: row.season }) }}</strong>
            <small>{{ row.chips.map((c) => c.label).join(" · ") }}</small>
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
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  min-height: 60px;
  border-top: 1px solid var(--border-light);
  color: inherit;
  text-decoration: none;
}
.mc-text {
  display: grid;
  flex: 1;
  min-width: 0;
}
.mc-text small {
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
.mc-record {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
</style>
