<script setup lang="ts">
import { computed } from "vue"
import type { GroupStanding } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import TeamBadge from "@/features/teams/components/TeamBadge.vue"
import { AppTable } from "@/shared/ui"
import { useI18n } from "vue-i18n"
import { LEAGUE_COLUMNS, formatGoalDiff } from "../utils/standingsColumns"

/**
 * Where a block of finishing places goes next, for a table that feeds more
 * than one thing.
 *
 * The fixed formats have one destination each, so a single tinted zone says
 * everything. A custom table can split — top four into the cup, next four into
 * a plate — and "these are the good places" is then not enough: the user needs
 * to see *which* of them is which, and that they are different.
 */
export interface StandingsBand {
  /** 1-based, inclusive. */
  fromRank: number
  toRank: number
  /** The destination's own name, shown in the key under the table. */
  label: string
  /** Which of the band colours to use; wraps past the last one. */
  colorIdx: number
}

const props = defineProps<{
  standings: GroupStanding[]
  teams: Team[]
  isFinished: boolean
  playedMatchdays: number
  totalMatchdays: number
  promotionCount?: number
  playoffQualifierCount?: number
  relegationCount: number
  /** A lower division's promotion play-off places, 1-based inclusive. */
  promotionPlayoffRange?: { fromRank: number; toRank: number }
  /** When set, replaces the single-zone tinting above. */
  bands?: StandingsBand[]
}>()

const { t } = useI18n()

const BAND_COLORS = 4

function bandOf(rank: number): StandingsBand | undefined {
  const place = rank + 1
  return props.bands?.find((b) => place >= b.fromRank && place <= b.toRank)
}

function bandClass(rank: number): string | undefined {
  const band = bandOf(rank)
  return band ? `lv-band--${band.colorIdx % BAND_COLORS}` : undefined
}

/** True on the last row of a band, which is where the divider line goes. */
function isBandEnd(rank: number): boolean {
  const band = bandOf(rank)
  return !!band && rank + 1 === band.toRank
}

const teamsById = computed(() => new Map(props.teams.map((t) => [t.id, t])))

function teamById(id: string) {
  return teamsById.value.get(id)
}

/** Sliding dozens of rows on every simulated match costs more than the motion is worth. */
const ANIMATE_ROWS_MAX = 24

const playoffCount = () => props.playoffQualifierCount ?? 0
const promoCount = () => props.promotionCount ?? 0

function isRelegated(rank: number) {
  return props.relegationCount > 0 && rank >= props.standings.length - props.relegationCount
}
function isFirstRelegated(rank: number) {
  return props.relegationCount > 0 && rank === props.standings.length - props.relegationCount
}
function isPromoted(rank: number) {
  return promoCount() > 0 && rank < promoCount()
}
function isLastPromoted(rank: number) {
  return promoCount() > 0 && rank === promoCount() - 1
}
function isPlayoffQualifier(rank: number) {
  const range = props.promotionPlayoffRange
  if (range) return rank + 1 >= range.fromRank && rank + 1 <= range.toRank
  return playoffCount() > 0 && rank < playoffCount()
}
function isLastPlayoffQualifier(rank: number) {
  const range = props.promotionPlayoffRange
  if (range) return rank + 1 === range.toRank
  return playoffCount() > 0 && rank === playoffCount() - 1
}
</script>

<template>
  <div class="lv-left">
    <AppTable dense flush class="lv-table">
      <thead>
        <tr>
          <th class="col-rank">#</th>
          <th class="col-team">{{ t("common.team") }}</th>
          <th
            v-for="col in LEAGUE_COLUMNS"
            :key="col.key"
            :title="t(col.titleKey)"
            :class="{ 'col-pts': col.key === 'pts' }"
          >
            {{ col.abbr }}
          </th>
        </tr>
      </thead>
      <TransitionGroup tag="tbody" name="standing-row" :css="standings.length <= ANIMATE_ROWS_MAX">
        <tr
          v-for="(row, rank) in standings"
          :key="row.teamId"
          :class="[
            bandClass(rank),
            {
              'lv-row--champion': rank === 0 && isFinished,
              'lv-band-end': isBandEnd(rank),
              'lv-pos--1':
                rank === 0 &&
                !bands &&
                !promotionCount &&
                !playoffCount() &&
                !promotionPlayoffRange,
              'lv-pos--2':
                rank === 1 &&
                !bands &&
                !promotionCount &&
                !playoffCount() &&
                !promotionPlayoffRange,
              'lv-pos--3':
                rank === 2 &&
                !bands &&
                !promotionCount &&
                !playoffCount() &&
                !promotionPlayoffRange,
              'lv-pos--4':
                rank === 3 &&
                !bands &&
                !promotionCount &&
                !playoffCount() &&
                !promotionPlayoffRange,
              'lv-pos--playoff': !bands && isPlayoffQualifier(rank),
              'lv-pos--playoff-last': !bands && isLastPlayoffQualifier(rank),
              'lv-pos--promoted': !bands && isPromoted(rank),
              'lv-pos--promoted-last': !bands && isLastPromoted(rank),
              // Not hidden by bands: a custom table can feed a next phase
              // and still drop its bottom places out of the tournament.
              'lv-pos--relegated': isRelegated(rank),
              'lv-pos--relegated-first': isFirstRelegated(rank),
            },
          ]"
        >
          <td class="col-rank">
            <span v-if="rank === 0 && isFinished" class="lv-crown">🏆</span>
            <span v-else>{{ rank + 1 }}</span>
          </td>
          <td class="col-team">
            <TeamBadge :team="teamById(row.teamId)" :fallback="row.teamId" />
          </td>
          <td>{{ row.played }}</td>
          <td>{{ row.drawn }}</td>
          <td>{{ row.lost }}</td>
          <td>{{ row.gf }}</td>
          <td>{{ row.ga }}</td>
          <td :class="{ 'gd-pos': row.gd > 0, 'gd-neg': row.gd < 0 }">
            {{ formatGoalDiff(row.gd) }}
          </td>
          <td class="col-pts">
            <strong>{{ row.pts }}</strong>
          </td>
        </tr>
      </TransitionGroup>
    </AppTable>

    <!-- Colour alone does not say where a block of places goes, so the key
         names each destination next to its own swatch. -->
    <ul v-if="bands?.length" class="lv-key">
      <li v-for="band in bands" :key="band.label + band.fromRank" class="lv-key-item">
        <span class="lv-key-dot" :class="`lv-band--${band.colorIdx % BAND_COLORS}`" />
        <span class="lv-key-range">
          {{ band.fromRank === band.toRank ? band.fromRank : `${band.fromRank}-${band.toRank}` }}
        </span>
        <span class="lv-key-label">{{ band.label }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.lv-left {
  min-width: 0;
}

.lv-table :deep(thead th),
.lv-table :deep(tbody td) {
  text-align: center;
}
.lv-table .col-rank {
  text-align: center;
  width: 24px;
  color: var(--text-muted);
}

.lv-table .col-team {
  text-align: start;
  min-width: 90px;
  max-width: 130px;
}
.col-pts {
  min-width: 32px;
}
.lv-row--champion td {
  background: color-mix(in srgb, var(--accent) 6%, var(--surface));
}
.lv-crown {
  font-size: var(--fs-xs);
}

/* ─── Position zone colors ─── */
.lv-pos--1 .col-rank {
  color: var(--accent-2) !important;
  font-weight: 700;
}
.lv-pos--2 .col-rank {
  color: var(--pos-2) !important;
  font-weight: 600;
}
.lv-pos--3 .col-rank {
  color: var(--pos-3) !important;
  font-weight: 600;
}
.lv-pos--4 .col-rank {
  color: var(--success) !important;
  font-weight: 600;
}
.lv-pos--playoff .col-rank {
  color: var(--accent-2) !important;
  font-weight: 600;
}
.lv-pos--promoted .col-rank {
  color: var(--success) !important;
  font-weight: 600;
}
.lv-pos--relegated .col-rank {
  color: var(--danger) !important;
  font-weight: 600;
}
/* ─── Destination bands ───
   A rail down the rank column rather than a full-row wash: the row background
   is already carrying the champion highlight and the zebra striping, and three
   tints stacked on one row read as mud. */
.lv-band--0 .col-rank {
  box-shadow: inset 3px 0 0 0 var(--success);
  color: var(--success) !important;
  font-weight: 700;
}
.lv-band--1 .col-rank {
  box-shadow: inset 3px 0 0 0 var(--pos-2);
  color: var(--pos-2) !important;
  font-weight: 700;
}
.lv-band--2 .col-rank {
  box-shadow: inset 3px 0 0 0 var(--accent-2);
  color: var(--accent-2) !important;
  font-weight: 700;
}
.lv-band--3 .col-rank {
  box-shadow: inset 3px 0 0 0 var(--pos-3);
  color: var(--pos-3) !important;
  font-weight: 700;
}

/* Where one destination stops and the next begins. */
.lv-band-end td {
  border-bottom: 1px solid var(--border);
}

.lv-key {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-1) var(--sp-3);
  margin: var(--sp-2) 0 0;
  padding: 0;
  list-style: none;
}

.lv-key-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--fs-xs);
  color: var(--text-muted);
  min-width: 0;
}

.lv-key-dot {
  width: 10px;
  height: 10px;
  flex-shrink: 0;
  border-radius: var(--radius-sm);
}

/* The swatch is the band colour itself, not a rail on a rank cell. */
.lv-key-dot.lv-band--0 {
  background: var(--success);
}
.lv-key-dot.lv-band--1 {
  background: var(--pos-2);
}
.lv-key-dot.lv-band--2 {
  background: var(--accent-2);
}
.lv-key-dot.lv-band--3 {
  background: var(--pos-3);
}

.lv-key-range {
  font-weight: 700;
  color: var(--text);
}

.lv-key-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gd-pos {
  color: color-mix(in srgb, var(--accent) 80%, var(--text));
}
.gd-neg {
  color: var(--danger);
}

@media (max-width: 600px) {
  /* Rank, team, P, D, L, GD, Pts stay; GF/GA are the columns dropped for width. */
  .lv-table th:nth-child(6),
  .lv-table td:nth-child(6),
  .lv-table th:nth-child(7),
  .lv-table td:nth-child(7) {
    display: none;
  }
}
</style>
