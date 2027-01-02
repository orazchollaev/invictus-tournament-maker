<script setup lang="ts">
/** One leg of a two-legged tie: its score as a pill, in the tie's own home and away order. */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import type { AggregateOffset } from "@/domain"
import type { Team } from "@/domain/types/team"
import type { MatchResult } from "@/domain/types/tournament"
import MatchScoreModal from "@/features/match/components/MatchScoreModal.vue"
import MatchStatsButton from "@/features/match/components/MatchStatsButton.vue"
import type { FlatMatch } from "../utils/types"

const props = defineProps<{
  match: FlatMatch
  leg: 1 | 2
  /** Side shown first — leg 2 is played with the fixture reversed. */
  homeId: string | null
  awayId: string | null
  result: MatchResult | null | undefined
  teams: Team[]
  /** Leg 2 cannot be entered before leg 1 has a result. */
  disabled?: boolean
  /** Manager mode: only the managed team's own fixtures stay editable. */
  locked?: boolean
  /** Leg 2 only: leg 1's score, in this row's home/away frame, to judge level on aggregate. */
  aggregateOffset?: AggregateOffset | null
}>()

const emit = defineEmits<{
  "set-result": [leg: 1 | 2, home: number, away: number, penHome?: number, penAway?: number]
  "clear-result": [leg: 1 | 2]
}>()

const { t } = useI18n()

function getTeam(id: string | null): Team | null {
  if (!id) return null
  return props.teams.find((t) => t.id === id) ?? null
}

const homeTeam = computed(() => getTeam(props.homeId))
const awayTeam = computed(() => getTeam(props.awayId))

const editing = ref(false)
const canEdit = computed(
  () => !!props.match.homeId && !!props.match.awayId && !props.disabled && !props.locked
)

/** Leg 2 is played the other way round. */
const score = computed(() => {
  const r = props.result
  if (!r) return "–"
  return props.leg === 1 ? `${r.home}–${r.away}` : `${r.away}–${r.home}`
})

/** Only the deciding leg offers a shootout. */
const requiresWinner = computed(() => props.leg === 2)
</script>

<template>
  <div class="leg">
    <button type="button" class="pill" :disabled="!canEdit" @click="editing = true">
      L{{ leg }}
      <bdi>{{ score }}</bdi>
      <small v-if="result?.ft">{{ t("matchStats.aet") }}</small>
    </button>
    <span v-if="result?.stats" class="report">
      <MatchStatsButton
        :home-team="homeTeam"
        :away-team="awayTeam"
        :result="result"
        :subtitle="`Leg ${leg}`"
        size="xs"
      />
    </span>

    <MatchScoreModal
      v-if="editing && canEdit"
      :home-team="homeTeam"
      :away-team="awayTeam"
      :result="result"
      :subtitle="`Leg ${leg}`"
      :requires-winner="requiresWinner"
      :match-id="match.id"
      :leg="leg"
      :aggregate-offset="leg === 2 ? aggregateOffset : null"
      @save="(h, a, ph, pa) => emit('set-result', leg, h, a, ph, pa)"
      @clear="emit('clear-result', leg)"
      @close="editing = false"
    />
  </div>
</template>

<style scoped>
.leg {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-2);
}
.pill,
.pill:hover {
  min-height: var(--control);
  padding: 0 14px;
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--fill-1);
  box-shadow: none;
  color: var(--text-muted);
  font-weight: 500;
}
.pill bdi {
  color: var(--text);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.pill:disabled {
  opacity: 1;
  cursor: default;
}
.pill:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}
.report {
  display: flex;
}
</style>
