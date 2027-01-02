<script setup lang="ts">
import { computed } from "vue"
import type { Team } from "@/domain/types/team"
import type { Group } from "@/domain/types/tournament"
import { useTeamLookup } from "@/features/teams/composables/useTeamLookup"
import { AppCard } from "@/shared/ui"
import { useEngineLabels } from "@/shared/composables/useEngineLabels"
import StandingsTable from "./StandingsTable.vue"

const props = defineProps<{
  group: Group
  teams: Team[]
  qualifiersPerGroup: number
  wildcardCount: number
}>()

const { engineLabel } = useEngineLabels()
const { teamById } = useTeamLookup(() => props.teams)

const lines = computed(() =>
  props.group.standings.map((row, i) => ({
    key: row.teamId,
    row,
    rank: i + 1,
    kind:
      i < props.qualifiersPerGroup
        ? ("through" as const)
        : i === props.qualifiersPerGroup && props.wildcardCount > 0
          ? ("maybe" as const)
          : null,
  }))
)
</script>

<template>
  <AppCard>
    <StandingsTable
      :lines="lines"
      :team-of="teamById"
      :title="engineLabel(group.name)"
      :matches="group.matches"
      compact
    />
  </AppCard>
</template>
