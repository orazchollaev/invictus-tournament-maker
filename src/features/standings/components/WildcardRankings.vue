<script setup lang="ts">
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import { useTeamLookup } from "@/features/teams/composables/useTeamLookup"
import { AppCard } from "@/shared/ui"
import { useEngineLabels } from "@/shared/composables/useEngineLabels"
import GroupLegend from "./GroupLegend.vue"
import StandingsTable from "./StandingsTable.vue"

const props = defineProps<{
  tournament: Tournament
  teams: Team[]
}>()

const { t } = useI18n()
const { engineLabel } = useEngineLabels()
const { teamById } = useTeamLookup(() => props.teams)

const wildcardCount = computed(() => props.tournament.wildcardCount ?? 0)

/** The best team of each group that did not go through directly. */
const candidates = computed(() => {
  const place = props.tournament.qualifiersPerGroup ?? 2
  return (props.tournament.groups ?? [])
    .flatMap((group) => {
      const row = group.standings[place]
      return row ? [{ row, group: engineLabel(group.name) }] : []
    })
    .sort((a, b) => b.row.pts - a.row.pts || b.row.gd - a.row.gd || b.row.gf - a.row.gf)
})

const lines = computed(() =>
  candidates.value.map(({ row }, i) => ({
    key: row.teamId,
    row,
    rank: i + 1,
    kind: i < wildcardCount.value ? ("maybe" as const) : null,
  }))
)

const matches = computed(() => props.tournament.groups?.flatMap((g) => g.matches) ?? [])

function groupOf(teamId: string) {
  return candidates.value.find((c) => c.row.teamId === teamId)?.group
}
</script>

<template>
  <div class="wildcards">
    <AppCard>
      <StandingsTable
        v-if="lines.length"
        :lines="lines"
        :team-of="teamById"
        :title="t('tournament.wildcardRace')"
        :matches="matches"
      >
        <template #note="{ row }">
          <small class="group">{{ groupOf(row.teamId) }}</small>
        </template>
      </StandingsTable>
      <div v-else class="empty-inline">
        {{ t("tournament.groupStageNotStarted") }}
      </div>
    </AppCard>
    <GroupLegend :wildcard-count="wildcardCount" />
  </div>
</template>

<style scoped>
.wildcards {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.group {
  flex: none;
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--text-muted);
}
</style>
