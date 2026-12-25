<script setup lang="ts">
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import type { Team } from "@/domain/types/team"
import TeamBadge from "@/features/teams/components/TeamBadge.vue"
import MatchScoreModal from "@/features/match/components/MatchScoreModal.vue"
import MatchStatsButton from "@/features/match/components/MatchStatsButton.vue"
import type { FlatMatch } from "../utils/types"

const props = defineProps<{ match: FlatMatch; teams: Team[]; locked?: boolean }>()

const emit = defineEmits<{
  "set-result": [match: FlatMatch, home: number, away: number, penHome?: number, penAway?: number]
  "clear-result": [match: FlatMatch]
}>()
const { t } = useI18n()
function getTeam(id: string | null): Team | null {
  if (!id) return null
  return props.teams.find((t) => t.id === id) ?? null
}

/* Same one-line row shape Group and League fixtures use — the score button is
   the whole edit affordance, so entry happens in the shared modal. */
const editing = ref(false)

/** The beaten side, on penalties when the score is level. */
const loser = computed(() => {
  const r = props.match.result
  if (!r) return null
  const diff = r.home - r.away || (r.penHome ?? 0) - (r.penAway ?? 0)
  return diff === 0 ? null : diff < 0 ? "home" : "away"
})
</script>

<template>
  <div class="fm-match">
    <TeamBadge
      :team="getTeam(match.homeId)"
      :size="14"
      reverse
      class="fx-team fx-team--home"
      :class="{ dim: loser === 'home' }"
    />

    <button
      class="fx-score-btn"
      :class="{ 'fx-score-btn--played': !!match.result }"
      :disabled="!match.homeId || !match.awayId || locked"
      @click="editing = true"
    >
      <template v-if="match.result">
        {{ match.result.home }} – {{ match.result.away }}
        <span v-if="match.result.ft" class="pen-sup">({{ t("matchStats.aet") }})</span>
        <span v-if="match.result.penHome !== undefined" class="pen-sup">
          ({{ match.result.penHome }}-{{ match.result.penAway }}p)
        </span>
      </template>
      <template v-else>vs</template>
    </button>

    <TeamBadge
      :team="getTeam(match.awayId)"
      :size="14"
      class="fx-team fx-team--away"
      :class="{ dim: loser === 'away' }"
    />

    <span class="fx-report">
      <MatchStatsButton
        :home-team="getTeam(match.homeId)"
        :away-team="getTeam(match.awayId)"
        :result="match.result"
        size="xs"
      />
    </span>

    <MatchScoreModal
      v-if="editing && match.homeId && match.awayId && !locked"
      :home-team="getTeam(match.homeId)"
      :away-team="getTeam(match.awayId)"
      :result="match.result"
      :match-id="match.id"
      requires-winner
      @save="(h, a, ph, pa) => emit('set-result', match, h, a, ph, pa)"
      @clear="emit('clear-result', match)"
      @close="editing = false"
    />
  </div>
</template>

<style scoped src="./fixture-row.css"></style>
<style scoped>
/* Mirrors LeagueMatchRow / GroupCard's .gs-match — the same row shape across
   League, Group and Bracket fixture lists, instead of a boxed card that only
   this view used. */
.fm-match {
  display: grid;
  grid-template-columns: 1fr auto 1fr 18px;
  align-items: center;
  gap: var(--sp-2);
  font-size: var(--fs-sm);
  padding: var(--sp-1);
  min-width: 0;
}
</style>
