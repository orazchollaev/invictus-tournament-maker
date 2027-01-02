<script setup lang="ts">
/** One team's line of a standings table in full, with its latest matches in it. */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { ChevronRight } from "@lucide/vue"
import { AppBigStats, AppSheet } from "@/shared/ui"
import type { GroupMatch } from "@/domain/types/tournament"
import type { TeamLike } from "@/domain/types/team"
import FormBlocks from "@/features/teams/components/FormBlocks.vue"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import WdlBar from "@/features/teams/components/WdlBar.vue"
import { formatGoalDiff, type StandingsRow } from "../utils/standingsColumns"

const props = defineProps<{
  row: StandingsRow
  teamOf: (id: string) => TeamLike
  matches?: GroupMatch[]
}>()

defineEmits<{ close: [] }>()

const { t } = useI18n()

const team = computed(() => props.teamOf(props.row.teamId))

const headline = computed(() => [
  { label: t("history.table.points"), value: props.row.pts },
  { label: t("playerDetail.goals"), value: `${props.row.gf}–${props.row.ga}` },
  { label: t("history.table.goalDiff"), value: formatGoalDiff(props.row.gd) },
])

/** The last five played, oldest first. */
const form = computed(() =>
  (props.matches ?? [])
    .filter((m) => m.result && [m.homeId, m.awayId].includes(props.row.teamId))
    .slice(-5)
    .map((m) => {
      const home = m.homeId === props.row.teamId
      const own = home ? m.result!.home : m.result!.away
      const other = home ? m.result!.away : m.result!.home
      return {
        outcome: own > other ? ("W" as const) : own < other ? ("L" as const) : ("D" as const),
        score: `${own}–${other}`,
        opponent: props.teamOf(home ? m.awayId : m.homeId).name,
      }
    })
)
</script>

<template>
  <AppSheet :title="t('history.tabs.statistics')" @close="$emit('close')">
    <RouterLink class="team" :to="`/teams/${row.teamId}`">
      <TeamCrest :team="team" :size="40" />
      <strong>{{ team.name }}</strong>
      <ChevronRight :size="18" />
    </RouterLink>
    <AppBigStats :items="headline" />
    <div class="body">
      <WdlBar :wins="row.won" :draws="row.drawn" :losses="row.lost" />
      <FormBlocks v-if="form.length" :items="form" />
    </div>
  </AppSheet>
</template>

<style scoped>
.team {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  padding: var(--sp-4);
  color: var(--text);
  font-size: var(--fs-md);
  text-decoration: none;
}
.team strong {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
.body {
  display: grid;
  gap: var(--sp-4);
  padding: 0 var(--sp-4) calc(var(--sp-4) + var(--safe-bottom));
}
</style>
