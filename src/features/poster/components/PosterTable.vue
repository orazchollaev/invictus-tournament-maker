<script setup lang="ts">
import type { Team } from "@/domain/types/team"
import type { GroupStanding } from "@/domain/types/tournament"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import { formatGoalDiff } from "@/features/standings/utils/standingsColumns"

const props = defineProps<{
  rows: GroupStanding[]
  teamById: (id: string) => Team | undefined
  /** A group card: played, goal difference and points only, so two fit side by side. */
  compact?: boolean
}>()

const COLUMNS_FULL = ["played", "won", "drawn", "lost", "gd", "pts"] as const
const COLUMNS_COMPACT = ["played", "gd", "pts"] as const
const HEADERS: Record<(typeof COLUMNS_FULL)[number], string> = {
  played: "P",
  won: "W",
  drawn: "D",
  lost: "L",
  gd: "GD",
  pts: "Pts",
}

const columns = props.compact ? COLUMNS_COMPACT : COLUMNS_FULL

function cell(row: GroupStanding, key: (typeof COLUMNS_FULL)[number]) {
  return key === "gd" ? formatGoalDiff(row.gd) : row[key]
}
</script>

<template>
  <table class="pt" :class="{ 'pt--compact': compact }">
    <thead>
      <tr>
        <th class="pt-rank">#</th>
        <th class="pt-team" />
        <th v-for="key in columns" :key="key" class="pt-num">{{ HEADERS[key] }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="(row, i) in rows" :key="row.teamId">
        <td class="pt-rank">{{ i + 1 }}</td>
        <td class="pt-team">
          <span class="poster-team">
            <TeamCrest v-if="teamById(row.teamId)" :team="teamById(row.teamId)!" :size="22" />
            <span class="poster-team-name">{{ teamById(row.teamId)?.name ?? "?" }}</span>
          </span>
        </td>
        <td v-for="key in columns" :key="key" class="pt-num" :class="{ 'pt-pts': key === 'pts' }">
          {{ cell(row, key) }}
        </td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped src="./poster.css"></style>
<style scoped>
/* Fixed layout: the number columns take their set widths and the team column
   the rest, so a long name ellipsises instead of running into the numbers.
   The app-wide cell borders and header strip are reset for a cleaner image. */
.pt {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: 17px;
}
.pt th,
.pt td {
  border: 0;
  padding: 7px 8px;
}
.pt th {
  background: none;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-muted);
}
.pt td {
  border-top: 1px solid var(--border-light);
}
.pt-rank {
  width: 32px;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.pt .pt-num {
  width: 52px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
.pt-pts {
  font-weight: 700;
}
.pt--compact {
  font-size: 16px;
}
.pt--compact .pt-num {
  width: 44px;
}
</style>
