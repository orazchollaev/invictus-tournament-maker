<script setup lang="ts">
import { computed, toRef } from "vue"
import { useI18n } from "vue-i18n"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import { AppCard, AppChips, AppPowerBadge } from "@/shared/ui"
import { useEngineLabels } from "@/shared/composables/useEngineLabels"
import { goalDiff, groupByFinish } from "@/pages/tournament/utils/participants/formatters"
import type { ParticipantRow } from "@/pages/tournament/utils/participants/types"
import { useParticipantRows } from "@/pages/tournament/composables/useParticipantRows"

const props = defineProps<{ teams: Team[]; tournament: Tournament }>()

const { t, locale } = useI18n()
const { engineLabel } = useEngineLabels()

const { sortKey, sortedRows } = useParticipantRows(
  toRef(props, "tournament"),
  toRef(props, "teams")
)

const sorts = computed(() => [
  { value: "result" as const, label: t("participants.result") },
  { value: "power" as const, label: t("teams.detail.powerRating") },
  { value: "gd" as const, label: t("history.table.goalDiff") },
  { value: "gf" as const, label: t("history.table.goalsFor") },
])

/** By result the list is cut into blocks of teams that finished alike; any other order is one list. */
const sections = computed(() =>
  sortKey.value === "result"
    ? groupByFinish(sortedRows.value, t, locale.value)
    : [{ label: "", rows: sortedRows.value }]
)

function record({ stats, groupName }: ParticipantRow) {
  const wdl = [
    `${stats.wins} ${t("participants.wins")}`,
    `${stats.draws} ${t("participants.draws")}`,
    `${stats.losses} ${t("participants.losses")}`,
  ].join(" ")
  return groupName ? `${engineLabel(groupName)} · ${wdl}` : wdl
}
</script>

<template>
  <div class="participants">
    <AppChips
      v-model="sortKey"
      class="no-swipe"
      :options="sorts"
      :label="t('participants.result')"
    />
    <AppCard v-for="(section, i) in sections" :key="section.label || i" :title="section.label">
      <template v-if="section.label && section.rows.length > 1" #actions>
        <span class="count">{{ section.rows.length }}</span>
      </template>
      <RouterLink
        v-for="row in section.rows"
        :key="row.team.id"
        class="row"
        :to="`/teams/${row.team.id}`"
      >
        <TeamCrest :team="row.team" :size="40" />
        <span class="text">
          <strong>{{ row.team.name }}</strong>
          <small>{{ record(row) }}</small>
        </span>
        <span v-if="sortKey === 'gd'" class="value">{{ goalDiff(row.stats) }}</span>
        <span v-else-if="sortKey === 'gf'" class="value">{{ row.stats.gf }}</span>
        <span v-else-if="sortKey === 'result' && row.leaguePosition !== null" class="value">
          {{ row.posInTier ?? row.leaguePosition }}.
        </span>
        <AppPowerBadge v-else :value="row.team.power" :color="row.team.color" />
      </RouterLink>
    </AppCard>
  </div>
</template>

<style scoped src="@/features/teams/components/list-row.css"></style>
<style scoped>
.count {
  color: var(--text-muted);
  font-size: var(--fs-sm);
}
.participants {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
</style>
