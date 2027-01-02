<script setup lang="ts">
/**
 * Every standings table in the app: groups, leagues, the wildcard race and a
 * league's all-time table. A phone shows the numbers people look for first;
 * tapping a row opens the rest.
 */
import { ref } from "vue"
import { useI18n } from "vue-i18n"
import type { GroupMatch } from "@/domain/types/tournament"
import type { Team, TeamLike } from "@/domain/types/team"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import TeamNameAuto from "@/features/teams/components/TeamNameAuto.vue"
import { useManagedTeamId } from "@/features/teams/composables/useManagedTeam"
import StandingSheet from "./StandingSheet.vue"
import { STANDINGS_COLUMNS, formatGoalDiff, type StandingsRow } from "../utils/standingsColumns"
import type { RankKind } from "../utils/standingsZones"

/** A team, or the name of the block of places that starts here. */
export type StandingsLine =
  | { key: string; heading: string; range: string }
  | { key: string; row: StandingsRow; rank: number; kind?: RankKind | null; lead?: boolean }

const props = defineProps<{
  lines: StandingsLine[]
  teamOf: (id: string) => Team | TeamLike | undefined
  /** Heads the team column, e.g. with the group's name. */
  title?: string
  /** Leaves the wide columns out on a big screen too. */
  compact?: boolean
  /** Sliding many rows on every simulated match costs more than the motion is worth. */
  still?: boolean
  /** The table's matches: a tapped team's latest ones are shown with its numbers. */
  matches?: GroupMatch[]
}>()

defineSlots<{ note?: (p: { row: StandingsRow }) => unknown }>()

const { t } = useI18n()
const managedId = useManagedTeamId()
const opened = ref<StandingsRow | null>(null)

const columns = props.compact ? STANDINGS_COLUMNS.filter((c) => !c.wide) : STANDINGS_COLUMNS

const teamOrName = (id: string): TeamLike => props.teamOf(id) ?? { name: id, color: "" }
</script>

<template>
  <table class="st">
    <thead>
      <tr>
        <th class="rank">#</th>
        <th class="team">{{ title ?? t("common.team") }}</th>
        <th
          v-for="col in columns"
          :key="col.key"
          :title="t(col.titleKey)"
          :class="[col.key, { wide: col.wide }]"
        >
          {{ t(col.abbrKey) }}
        </th>
      </tr>
    </thead>
    <TransitionGroup tag="tbody" name="standing-row" :css="!still">
      <template v-for="line in lines">
        <tr v-if="'heading' in line" :key="line.key" class="zone">
          <!-- Only the columns a phone shows: spanning the hidden ones too makes the
               browser lay them out, and the team names lose their width to them. -->
          <td colspan="5">
            <span v-if="line.heading">{{ line.heading }}</span>
            <bdi>{{ line.range }}</bdi>
          </td>
        </tr>
        <tr
          v-else
          :key="`row-${line.key}`"
          class="row"
          :class="{ lead: line.lead, mine: line.row.teamId === managedId }"
        >
          <td>
            <span class="badge" :class="line.kind">{{ line.rank }}</span>
          </td>
          <td>
            <button type="button" class="open" @click="opened = line.row">
              <TeamCrest :team="teamOrName(line.row.teamId)" :size="28" />
              <span class="name">
                <TeamNameAuto :team="teamOf(line.row.teamId)" :fallback="line.row.teamId" />
              </span>
              <slot name="note" :row="line.row" />
            </button>
          </td>
          <td
            v-for="col in columns"
            :key="col.key"
            :class="{ wide: col.wide, pts: col.key === 'pts' }"
          >
            {{ col.key === "gd" ? formatGoalDiff(line.row.gd) : line.row[col.key] }}
          </td>
        </tr>
      </template>
    </TransitionGroup>
  </table>

  <StandingSheet
    v-if="opened"
    :row="opened"
    :team-of="teamOrName"
    :matches="matches"
    @close="opened = null"
  />
</template>

<style scoped src="./rank-badge.css"></style>
<style scoped>
.st {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: var(--fs-base);
  font-variant-numeric: tabular-nums;
}
th,
td {
  padding: 0;
  border: 0;
  text-align: center;
}
th {
  width: 34px;
  padding: 10px 0 var(--sp-1-5);
  background: none;
  font-size: var(--fs-xs);
  font-weight: 500;
  white-space: nowrap;
}
th.gd {
  width: 44px;
}
th.rank {
  width: 50px;
}
th.team {
  width: auto;
  font-size: var(--fs-sm);
  font-weight: 600;
  text-align: start;
}
th.pts {
  width: 48px;
}
.row {
  position: relative;
}
.row:active {
  background: var(--bg-hover);
}
.row td {
  height: 46px;
  border-top: 1px solid var(--border-light);
}
td.pts {
  font-size: 17px;
  font-weight: 700;
}

/* The button's hit area is the whole row. */
.open,
.open:hover {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 46px;
  padding: 0;
  border: 0;
  background: none;
  box-shadow: none;
  color: inherit;
  font-size: var(--fs-base);
  text-align: start;
}
.open:active:not(:disabled) {
  transform: none;
}
.open::after {
  content: "";
  position: absolute;
  inset: 0;
}
.open:focus-visible {
  outline: none;
}
.open:focus-visible::after {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}
.name {
  flex: 0 1 auto;
  min-width: 0;
}

.zone {
  border-top: 1px solid var(--border-light);
}
.zone td {
  padding: 10px var(--card-x, var(--sp-4)) var(--sp-1);
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--text-muted);
  text-align: start;
}
.zone td span {
  margin-inline-end: var(--sp-1);
}
.zone + .row td {
  border-top: 0;
}

.mine td {
  background: color-mix(in srgb, var(--t-color) 12%, transparent);
}
.lead td {
  border-color: transparent;
  background: var(--t-color);
  color: var(--t-ink);
}
.lead .badge {
  background: var(--t-accent);
  box-shadow: none;
  color: var(--t-accent-ink);
}

@media (max-width: 600px) {
  .wide {
    display: none;
  }
}
</style>
