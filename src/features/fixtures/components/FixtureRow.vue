<script setup lang="ts">
/** One fixture on one line: a tap anywhere on it opens the score. */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { Play } from "@lucide/vue"
import type { Team } from "@/domain/types/team"
import type { MatchResult } from "@/domain/types/tournament"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import TeamNameAuto from "@/features/teams/components/TeamNameAuto.vue"
import { useManagedTeamId } from "@/features/teams/composables/useManagedTeam"
import MatchScoreModal from "@/features/match/components/MatchScoreModal.vue"
import MatchStatsButton from "@/features/match/components/MatchStatsButton.vue"

const props = defineProps<{
  homeTeam: Team | undefined
  awayTeam: Team | undefined
  result: MatchResult | null
  /** Identifies the fixture, so the modal can offer to play it out live. */
  matchId?: string
  /** Matchday label, shown as the modal's subtitle. */
  label?: string
  locked?: boolean
  /** A knockout match: a level score goes to penalties. */
  requiresWinner?: boolean
}>()

const emit = defineEmits<{
  save: [home: number, away: number, penHome?: number, penAway?: number]
  clear: []
}>()

const { t } = useI18n()
const managedId = useManagedTeamId()

const editing = ref(false)

/** The beaten side, on penalties when the score is level. */
const loser = computed(() => {
  const r = props.result
  if (!r) return null
  const diff = r.home - r.away || (r.penHome ?? 0) - (r.penAway ?? 0)
  return diff === 0 ? null : diff < 0 ? "home" : "away"
})

const isMine = computed(
  () => !!managedId.value && [props.homeTeam?.id, props.awayTeam?.id].includes(managedId.value)
)
</script>

<template>
  <div class="fixture" :class="{ mine: isMine }">
    <span class="side home" :class="{ beaten: loser === 'home' }">
      <TeamNameAuto :team="homeTeam" />
    </span>
    <TeamCrest v-if="homeTeam" :team="homeTeam" :size="28" />
    <span v-else />

    <button
      type="button"
      class="score"
      :class="{ open: !result }"
      :disabled="locked || !homeTeam || !awayTeam"
      :aria-label="`${homeTeam?.name ?? ''} – ${awayTeam?.name ?? ''}`"
      @click="editing = true"
    >
      <template v-if="result">
        <bdi>{{ result.home }}–{{ result.away }}</bdi>
        <small v-if="result.penHome !== undefined">
          ({{ result.penHome }}–{{ result.penAway }}p)
        </small>
        <small v-else-if="result.ft">{{ t("matchStats.aet") }}</small>
      </template>
      <Play v-else-if="!locked" :size="16" />
      <template v-else>{{ t("common.vs") }}</template>
    </button>

    <TeamCrest v-if="awayTeam" :team="awayTeam" :size="28" />
    <span v-else />
    <span class="side" :class="{ beaten: loser === 'away' }">
      <TeamNameAuto :team="awayTeam" />
    </span>

    <!-- Always a column, filled or not, so rows stay aligned down the list. -->
    <span class="report">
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
      :requires-winner="requiresWinner"
      @save="(h, a, ph, pa) => emit('save', h, a, ph, pa)"
      @clear="emit('clear')"
      @close="editing = false"
    />
  </div>
</template>

<style scoped>
.fixture {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 28px 64px 28px minmax(0, 1fr) 18px;
  align-items: center;
  gap: var(--sp-2);
  min-height: 54px;
  padding: var(--sp-1-5) var(--sp-3);
  font-size: var(--fs-base);
  font-weight: 600;
  /* A long fixture list is one unbroken column of these with no
     virtualization; off-screen rows skip layout and paint until they near the
     viewport. The intrinsic size keeps the scrollbar from jumping. */
  content-visibility: auto;
  contain-intrinsic-size: auto 54px;
}
.fixture:has(.score:active) {
  background: var(--bg-hover);
}
.mine {
  background: color-mix(in srgb, var(--t-color) 12%, transparent);
}
.side {
  min-width: 0;
}
.home {
  text-align: end;
}
/* The beaten side steps back; nothing else marks the winner. */
.beaten {
  font-weight: 400;
  color: var(--text-muted);
}

.score,
.score:hover {
  display: grid;
  place-items: center;
  align-content: center;
  gap: 0;
  min-height: 36px;
  padding: 0;
  border: 0;
  border-radius: 10px;
  background: var(--fill-1);
  box-shadow: none;
  color: var(--text);
  font-size: var(--fs-md);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.1;
  white-space: nowrap;
}
.score.open {
  color: var(--text-muted);
}
.score small {
  font-size: 11px;
  font-weight: 500;
  color: var(--text-muted);
}
.score:active:not(:disabled) {
  transform: none;
}
.score:disabled {
  opacity: 1;
  cursor: default;
}
/* The button's hit area is the whole row; the report button sits above it. */
.score:not(:disabled)::after {
  content: "";
  position: absolute;
  inset: 0;
}
.score:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}
.report {
  position: relative;
  z-index: 1;
  display: flex;
  justify-content: flex-end;
}
</style>
