<script setup lang="ts">
import { computed, ref } from "vue"
import type { Tournament } from "@/modules/tournament/types"
import type { Team } from "@/modules/teams/types"
import BracketMatchCard from "./BracketMatchCard.vue"
import { type DisplayMatch, type ConnInfo, buildConnInfo, reuseDisplayRounds } from "./bracketUtils"
import { useSettingsStore } from "@/modules/settings/store"
import { LARGE_BRACKET } from "./bracketUtils"
import { useEngineLabels } from "@/composables/useEngineLabels"
import { useBracketTeams } from "@/modules/tournament/composables/useBracketTeams"

const props = defineProps<{ tournament: Tournament; teams: Team[]; isExporting?: boolean }>()
const emit = defineEmits<{
  "set-result": [
    round: number,
    match: number,
    home: number,
    away: number,
    penHome?: number,
    penAway?: number,
  ]
  "set-leg2-result": [
    round: number,
    match: number,
    home: number,
    away: number,
    penHome?: number,
    penAway?: number,
  ]
  "sim-match": [round: number, match: number]
  "sim-leg1": [round: number, match: number]
  "sim-leg2": [round: number, match: number]
  "set-third-place-result": [home: number, away: number, penHome?: number, penAway?: number]
  "clear-result": [round: number, match: number]
  "clear-leg2-result": [round: number, match: number]
  "clear-third-place-result": []
  "sim-third-place": []
}>()
const settings = useSettingsStore()
const { engineLabel } = useEngineLabels()
const teamById = useBracketTeams(() => props.teams)
const hoveredTeamId = ref<string | null>(null)
/** Entrance animations on a hundred cards at once are felt on a phone; skip them. */
const isLarge = computed(() => (props.tournament.rounds[0]?.matches.length ?? 0) > LARGE_BRACKET)
const thirdPlaceMatch = computed(() => props.tournament.thirdPlaceMatch ?? null)

// ── Bracket data ──────────────────────────────────────────────
const allRounds = computed(() => props.tournament.rounds)
let lastDisplayRounds: DisplayMatch[][] | undefined
const displayRounds = computed(
  (): DisplayMatch[][] =>
    (lastDisplayRounds = reuseDisplayRounds(allRounds.value, lastDisplayRounds))
)

// ── Layout constants ──────────────────────────────────────────
const CARD_H = 58 // 28 home + 28 away + 2px outer borders
const CARD_H_DOUBLE = 58 // same: no extra rows
const CARD_GAP = 20
const CARD_W = 190
const COL_GAP = 32
const HEADER_H = 28

function isDoubleLegRound(ri: number): boolean {
  return displayRounds.value[ri]?.[0]?.leg2Result !== undefined
}

function cardH(ri: number): number {
  return isDoubleLegRound(ri) ? CARD_H_DOUBLE : CARD_H
}

const totalBracketH = computed(() => {
  const n = displayRounds.value[0]?.length ?? 1
  const h = cardH(0)
  return n * h + (n - 1) * CARD_GAP
})

function matchCenterY(ri: number, mi: number): number {
  const n = displayRounds.value[0]?.length ?? 1
  const h0 = cardH(0)
  const totalH = n * h0 + (n - 1) * CARD_GAP
  const slot = totalH / (displayRounds.value[ri]?.length ?? 1)
  return slot * mi + slot / 2
}

function cardTop(ri: number, mi: number): number {
  return matchCenterY(ri, mi) - cardH(ri) / 2
}

// ── Hover helpers ─────────────────────────────────────────────
function isMatchDimmed(ri: number, mi: number): boolean {
  if (!settings.bracketHighlightOnHover || !hoveredTeamId.value) return false
  const m = displayRounds.value[ri]?.[mi]
  return m?.homeId !== hoveredTeamId.value && m?.awayId !== hoveredTeamId.value
}

// ── SVG connectors ────────────────────────────────────────────
// Memoized as computed so pan/zoom-driven re-renders (or unrelated prop changes like
// isExporting) don't recompute connector geometry — only actual match/hover/settings changes do.
const connectorInfosByRound = computed<ConnInfo[][]>(() =>
  displayRounds.value.slice(0, -1).map((_, ri) => {
    const nextCount = displayRounds.value[ri + 1]?.length ?? 0
    return Array.from({ length: nextCount }, (_, ci) =>
      buildConnInfo(
        ri,
        ci,
        displayRounds.value,
        teamById.value,
        matchCenterY,
        hoveredTeamId.value,
        settings.bracketHighlightOnHover,
        0,
        settings.bracketConnectorColors
      )
    )
  })
)

const svgSegmentsByRound = computed(() =>
  connectorInfosByRound.value.map((infos) => infos.map((p) => svgSegments(p, COL_GAP)))
)

// Transition only matters when hover-highlight is on — skip it otherwise to cut
// per-path style/transition bookkeeping for large brackets.
const connectorTransition = computed(() =>
  settings.bracketHighlightOnHover ? "stroke-opacity 0.2s ease, stroke 0.2s ease" : undefined
)

function svgSegments(p: ConnInfo, w: number) {
  const mid = w / 2
  const yMid = (p.ay + p.by) / 2
  const base = p.active ? "var(--accent)" : "var(--border)"
  const baseOp = p.active ? 0.55 : 0.4
  const dimOp = 0.08

  // Per-strand opacity: dimmed connector → both dim; hover active → only the hovered side shows
  const topOp = p.dimmed
    ? dimOp
    : p.hoverActive
      ? p.topHovered
        ? 0.9
        : dimOp
      : p.topColor
        ? 0.85
        : baseOp
  const botOp = p.dimmed
    ? dimOp
    : p.hoverActive
      ? p.bottomHovered
        ? 0.9
        : dimOp
      : p.bottomColor
        ? 0.85
        : baseOp

  // One path per strand instead of three — same visual (H→V→H elbow), 66% fewer
  // path elements per connector. Big win on large brackets (100+ connectors on Android).
  return [
    {
      d: `M0,${p.ay} H${mid} V${yMid - 1} H${w}`,
      stroke: p.topColor ?? base,
      opacity: topOp,
      w: 2,
    },
    {
      d: `M0,${p.by} H${mid} V${yMid + 1} H${w}`,
      stroke: p.bottomColor ?? base,
      opacity: botOp,
      w: 2,
    },
  ]
}
</script>

<template>
  <div class="bracket-wrap">
    <div class="bracket" :style="{ height: totalBracketH + HEADER_H + 'px' }">
      <template v-for="(roundMatches, ri) in displayRounds" :key="'round-' + ri">
        <div class="round-col" :style="{ width: CARD_W + 'px' }">
          <div class="round-title" :class="{ 'final-title': ri === displayRounds.length - 1 }">
            {{ engineLabel(allRounds[ri].name) }}
          </div>
          <div class="matches-area" :style="{ height: totalBracketH + 'px' }">
            <BracketMatchCard
              v-for="(match, mi) in roundMatches"
              :key="match.id"
              :match="match"
              :teams="teams"
              :is-final="ri === displayRounds.length - 1"
              :is-exporting="isExporting"
              :dimmed="isMatchDimmed(ri, mi)"
              :class="{ 'mc--static': isLarge }"
              :style="{
                position: 'absolute',
                top: cardTop(ri, mi) + 'px',
                insetInlineStart: 0,
                insetInlineEnd: 0,
                animationDelay: `${ri * 0.08 + mi * 0.05}s`,
              }"
              @set-result="
                (h, a, ph, pa) =>
                  emit('set-result', match._origRound, match._origMatch, h, a, ph, pa)
              "
              @set-leg2-result="
                (h, a, ph, pa) =>
                  emit('set-leg2-result', match._origRound, match._origMatch, h, a, ph, pa)
              "
              @clear-result="emit('clear-result', match._origRound, match._origMatch)"
              @clear-leg2-result="emit('clear-leg2-result', match._origRound, match._origMatch)"
              @sim-match="emit('sim-match', match._origRound, match._origMatch)"
              @sim-leg1="emit('sim-leg1', match._origRound, match._origMatch)"
              @sim-leg2="emit('sim-leg2', match._origRound, match._origMatch)"
              @hover-team="
                (id) => {
                  hoveredTeamId = id
                }
              "
            />
          </div>
        </div>

        <div
          v-if="ri < displayRounds.length - 1"
          class="conn-col"
          :style="{
            width: COL_GAP + 'px',
            marginTop: HEADER_H + 'px',
            height: totalBracketH + 'px',
          }"
        >
          <svg width="100%" height="100%" style="display: block; overflow: visible">
            <template v-for="(segs, pi) in svgSegmentsByRound[ri]" :key="pi">
              <path
                v-for="(seg, si) in segs"
                :key="si"
                :d="seg.d"
                fill="none"
                :stroke-width="seg.w"
                :style="{
                  stroke: seg.stroke,
                  strokeOpacity: seg.opacity,
                  transition: connectorTransition,
                }"
              />
            </template>
          </svg>
        </div>
      </template>

      <!-- ── 3rd place ── -->
      <template v-if="tournament.hasThirdPlace && thirdPlaceMatch">
        <div
          class="tp-divider"
          :style="{ marginTop: HEADER_H + 'px', height: totalBracketH + 'px' }"
        />
        <div class="round-col" :style="{ width: CARD_W + 'px' }">
          <div class="round-title tp-title">3rd Place</div>
          <div class="matches-area" :style="{ height: totalBracketH + 'px' }">
            <BracketMatchCard
              :match="thirdPlaceMatch!"
              :teams="teams"
              variant="third-place"
              :is-exporting="isExporting"
              :style="{
                position: 'absolute',
                top: totalBracketH / 2 - CARD_H / 2 + 'px',
                insetInlineStart: 0,
                insetInlineEnd: 0,
              }"
              @set-result="(h, a, ph, pa) => emit('set-third-place-result', h, a, ph, pa)"
              @clear-result="emit('clear-third-place-result')"
              @sim-match="emit('sim-third-place')"
            />
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.bracket-wrap {
  width: fit-content;
  max-width: 100%;
  overflow-x: auto;
  padding-bottom: 8px;
}
.bracket {
  display: flex;
  align-items: flex-start;
  position: relative;
}

.round-col {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}
.round-title {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
  padding: 4px 8px 8px;
  text-align: center;
  height: 28px;
  box-sizing: border-box;
  flex-shrink: 0;
}
.final-title {
  color: var(--gold) !important;
}
.tp-title {
  color: var(--accent-2);
}

.matches-area {
  position: relative;
  width: 100%;
}

.conn-col {
  flex-shrink: 0;
}
/* The elbows are drawn from the earlier round on the left. Right to left, the
   rounds run the other way, so the lines turn round with them. */
[dir="rtl"] .conn-col svg {
  transform: scaleX(-1);
}

.tp-divider {
  width: 1px;
  background: var(--border-light);
  flex-shrink: 0;
  margin-inline-start: 16px;
  margin-inline-end: 16px;
  opacity: 0.5;
}
</style>
