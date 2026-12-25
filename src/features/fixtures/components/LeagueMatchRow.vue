<script setup lang="ts">
import { ref } from "vue"
import TeamBadge from "@/features/teams/components/TeamBadge.vue"
import type { Team } from "@/domain/types/team"
import type { MatchResult } from "@/domain/types/tournament"
import MatchScoreModal from "@/features/match/components/MatchScoreModal.vue"
import MatchStatsButton from "@/features/match/components/MatchStatsButton.vue"

defineProps<{
  homeTeam: Team | undefined
  awayTeam: Team | undefined
  result: MatchResult | null
  /** Identifies the fixture, so the modal can offer to play it out live. */
  matchId?: string
  /** Matchday label, shown as the modal's subtitle. */
  label?: string
  locked?: boolean
}>()

const emit = defineEmits<{
  save: [home: number, away: number]
  clear: []
}>()

/* The score button is the whole edit affordance now: the row is one line tall,
   so entry happens in the modal where there is room for it. */
const editing = ref(false)
</script>

<template>
  <div class="lv-match">
    <TeamBadge
      :team="homeTeam"
      :size="14"
      reverse
      class="lv-team lv-team--home"
      :class="{ 'lv-team--beaten': result && result.home < result.away }"
    />

    <button
      class="lv-score-btn"
      :class="{ 'lv-score-btn--played': !!result, 'lv-score-btn--locked': locked }"
      :disabled="locked"
      @click="editing = true"
    >
      <template v-if="result">{{ result.home }} – {{ result.away }}</template>
      <template v-else>vs</template>
    </button>

    <TeamBadge
      :team="awayTeam"
      :size="14"
      class="lv-team lv-team--away"
      :class="{ 'lv-team--beaten': result && result.away < result.home }"
    />

    <!-- Always a column, filled or not, so rows stay aligned down the list. -->
    <span class="lv-report">
      <MatchStatsButton
        :home-team="homeTeam"
        :away-team="awayTeam"
        :result="result"
        :subtitle="label"
        size="xs"
      />
    </span>

    <!-- Inside the row, so the component keeps a single root element. -->
    <MatchScoreModal
      v-if="editing && !locked"
      :home-team="homeTeam"
      :away-team="awayTeam"
      :result="result"
      :match-id="matchId"
      :subtitle="label"
      @save="(h, a) => emit('save', h, a)"
      @clear="emit('clear')"
      @close="editing = false"
    />
  </div>
</template>

<style scoped>
/* Three columns: the per-match simulate button moved into the modal, so the
   names get its width back. */
.lv-match {
  display: grid;
  grid-template-columns: 1fr auto 1fr 18px;
  align-items: center;
  gap: var(--sp-2);
  font-size: var(--fs-base);
  padding: var(--sp-1) 0;
  min-width: 0;
  /* A long fixture list (many groups, many matchdays) is one unbroken column
     of these with no virtualization — off-screen rows still cost layout and
     paint on every scroll frame without this. content-visibility skips that
     work until a row is actually near the viewport; contain-intrinsic-size
     is the row's approximate height so the scrollbar doesn't jump once it
     does. */
  content-visibility: auto;
  contain-intrinsic-size: auto 40px;
}

.lv-report {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.lv-team {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  min-width: 0;
  color: var(--text);
}
/* The beaten side steps back; nothing else marks the winner. */
.lv-team--beaten {
  color: var(--text-muted);
}

.lv-team :deep(.name) {
  font-size: var(--fs-sm);
}
.lv-team--home {
  justify-content: flex-end;
  text-align: end;
}
.lv-team--away {
  justify-content: flex-start;
}

.lv-score-btn {
  font-family: var(--font);
  font-size: var(--fs-sm);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  justify-content: center;
  background: var(--bg);
  border: 1px solid transparent;
  border-radius: var(--radius);
  cursor: pointer;
  flex-shrink: 0;
  display: flex;
  color: var(--text-muted);
  padding: var(--sp-1) var(--sp-2);
  min-width: 50px;
}
.lv-score-btn--played {
  color: var(--text);
}
.lv-score-btn:hover:not(:disabled) {
  border-color: var(--accent);
  color: var(--accent);
}
.lv-score-btn--locked {
  cursor: default;
  pointer-events: none;
}

@media (max-width: 600px) {
  .lv-match {
    padding: var(--sp-1) 0;
  }
}
</style>
