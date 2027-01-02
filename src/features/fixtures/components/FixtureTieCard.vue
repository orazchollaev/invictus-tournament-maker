<script setup lang="ts">
import { computed } from "vue"
import type { Team } from "@/domain/types/team"
import { getWinnerId, leg2Offset, type AggregateOffset } from "@/domain"
import { AppCard } from "@/shared/ui"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import TeamNameAuto from "@/features/teams/components/TeamNameAuto.vue"
import FixtureLegRow from "./FixtureLegRow.vue"
import type { FlatMatch } from "../utils/types"

const props = defineProps<{ match: FlatMatch; teams: Team[]; locked?: boolean }>()
const emit = defineEmits<{
  "set-result": [
    match: FlatMatch,
    leg: 1 | 2,
    home: number,
    away: number,
    penHome?: number,
    penAway?: number,
  ]
  "clear-result": [match: FlatMatch, leg: 1 | 2]
}>()

function getTeam(id: string | null): Team | null {
  if (!id) return null
  return props.teams.find((t) => t.id === id) ?? null
}

const homeTeam = computed(() => getTeam(props.match.homeId))
const awayTeam = computed(() => getTeam(props.match.awayId))

/** Both legs together, in the tie's home and away order; leg 2 is played the other way round. */
const aggregate = computed(() => {
  const { result, leg2Result } = props.match
  if (!result || !leg2Result) return null
  return {
    score: `${result.home + leg2Result.away}–${result.away + leg2Result.home}`,
    pens: leg2Result.penHome === undefined ? "" : `(${leg2Result.penAway}–${leg2Result.penHome}p)`,
  }
})
const winnerId = computed(() => (aggregate.value ? getWinnerId(props.match) : null))

/** Leg 2's row frame is home=awayId/away=homeId, so leg 1's score offsets swapped. */
function leg2AggregateOffset(match: FlatMatch): AggregateOffset | null {
  return leg2Offset(match)
}
</script>

<template>
  <AppCard>
    <div class="tie">
      <span class="side" :class="{ beaten: winnerId && winnerId !== match.homeId }">
        <TeamCrest v-if="homeTeam" :team="homeTeam" :size="52" />
        <TeamNameAuto :team="homeTeam" />
      </span>
      <span class="total">
        <strong>{{ aggregate?.score ?? "–" }}</strong>
        <small v-if="aggregate?.pens">{{ aggregate.pens }}</small>
      </span>
      <span class="side" :class="{ beaten: winnerId && winnerId !== match.awayId }">
        <TeamCrest v-if="awayTeam" :team="awayTeam" :size="52" />
        <TeamNameAuto :team="awayTeam" />
      </span>
    </div>
    <div class="legs">
      <FixtureLegRow
        :match="match"
        :leg="1"
        :home-id="match.homeId"
        :away-id="match.awayId"
        :result="match.result"
        :teams="teams"
        :locked="locked"
        @set-result="(leg, h, a, ph, pa) => emit('set-result', match, leg, h, a, ph, pa)"
        @clear-result="(leg) => emit('clear-result', match, leg)"
      />
      <!-- Leg 2 is played at the other venue, so the sides swap. -->
      <FixtureLegRow
        :match="match"
        :leg="2"
        :home-id="match.awayId"
        :away-id="match.homeId"
        :result="match.leg2Result"
        :teams="teams"
        :disabled="!match.result"
        :locked="locked"
        :aggregate-offset="leg2AggregateOffset(match)"
        @set-result="(leg, h, a, ph, pa) => emit('set-result', match, leg, h, a, ph, pa)"
        @clear-result="(leg) => emit('clear-result', match, leg)"
      />
    </div>
  </AppCard>
</template>

<style scoped>
.tie {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: var(--sp-2);
  padding: var(--sp-4) var(--sp-3) var(--sp-3);
  text-align: center;
  font-weight: 600;
}
.side {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: var(--sp-2);
}
.beaten {
  font-weight: 400;
  color: var(--text-muted);
}
.total {
  display: grid;
}
.total strong {
  font-size: 38px;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.04em;
  line-height: 1;
}
.total small {
  margin-top: var(--sp-1);
  font-size: var(--fs-sm);
  font-weight: 500;
  color: var(--text-muted);
}
.legs {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--sp-2);
  padding: 0 var(--sp-3) 14px;
}
</style>
