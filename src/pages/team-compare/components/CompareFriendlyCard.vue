<script setup lang="ts">
/**
 * A friendly between the two teams on the compare page: roll it instantly or
 * watch it live. Friendlies are kept until the app closes (useFriendlies) —
 * they never touch a tournament, so history, head-to-head, form and injuries
 * stay exactly as they were.
 */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { ChevronRight, PlayCircle, Shuffle } from "@lucide/vue"
import { AppButton, AppCard, AppIcon, AppToggle } from "@/shared/ui"
import { usePlayersStore } from "@/data/players/store"
import TeamBadge from "@/features/teams/components/TeamBadge.vue"
import LiveMatchModal from "@/features/match/components/LiveMatchModal.vue"
import MatchStatsModal from "@/features/match/components/MatchStatsModal.vue"
import type { Team } from "@/domain/types/team"
import { useFriendlies } from "../composables/useFriendlies"
import { playFriendly, type FriendlyMatch } from "../utils/friendly"

const props = defineProps<{
  homeTeam: Team
  awayTeam: Team
  teams: Team[]
}>()

const { t } = useI18n()
const playersStore = usePlayersStore()

const neutral = ref(false)
const requiresWinner = ref(false)

/** Shown newest first: up to ten of this pairing's friendlies this session. */
const SHOWN = 10
const { forPair, keep } = useFriendlies(
  computed(() => props.homeTeam.id),
  computed(() => props.awayTeam.id)
)
const played = computed(() => forPair.value.slice(0, SHOWN))

function play(): FriendlyMatch {
  return playFriendly(
    props.homeTeam,
    props.awayTeam,
    {
      home: playersStore.byTeam(props.homeTeam.id),
      away: playersStore.byTeam(props.awayTeam.id),
    },
    { neutral: neutral.value, requiresWinner: requiresWinner.value }
  )
}

function simulate() {
  keep(play())
}

// ─── Live ────────────────────────────────────────────────────────
const live = ref<FriendlyMatch | null>(null)

function watchLive() {
  live.value = play()
}

/** Watched to the whistle: it happened. Walked away mid-match: it did not. */
function onLiveFinish() {
  if (live.value) keep(live.value)
  live.value = null
}

// ─── Report ──────────────────────────────────────────────────────
const opened = ref<FriendlyMatch | null>(null)

function teamOf(id: string) {
  return props.teams.find((x) => x.id === id)
}

function subtitleOf(match: FriendlyMatch) {
  const r = match.result
  if (r.penHome !== undefined && r.penAway !== undefined) {
    return `${t("liveMatch.penalties")} ${r.penHome}–${r.penAway}`
  }
  return r.ft ? t("matchStats.aet") : ""
}

const subtitle = computed(() => t("teams.friendly.title"))
</script>

<template>
  <div>
    <AppCard :title="t('teams.friendly.title')" padding="md">
      <div class="options">
        <div class="option">
          <span class="option-label">{{ t("teams.friendly.neutral") }}</span>
          <AppToggle v-model="neutral" :aria-label="t('teams.friendly.neutral')" />
        </div>
        <div class="option">
          <div class="option-text">
            <span class="option-label">{{ t("teams.friendly.requiresWinner") }}</span>
            <span class="option-hint">{{ t("teams.friendly.requiresWinnerHint") }}</span>
          </div>
          <AppToggle v-model="requiresWinner" :aria-label="t('teams.friendly.requiresWinner')" />
        </div>
      </div>

      <div class="actions">
        <AppButton block @click="simulate">
          <AppIcon :icon="Shuffle" size="sm" />
          {{ t("matchScore.simulate") }}
        </AppButton>
        <AppButton variant="filled" block @click="watchLive">
          <AppIcon :icon="PlayCircle" size="sm" />
          {{ t("teams.friendly.watchLive") }}
        </AppButton>
      </div>

      <ul v-if="played.length" class="results">
        <li v-for="match in played" :key="match.id">
          <button class="result" @click="opened = match">
            <TeamBadge :team="teamOf(match.homeId)" :size="16" reverse class="result-team" />
            <span class="result-score">
              {{ match.result.home }}–{{ match.result.away }}
              <small v-if="subtitleOf(match)">{{ subtitleOf(match) }}</small>
            </span>
            <TeamBadge :team="teamOf(match.awayId)" :size="16" class="result-team" />
            <AppIcon :icon="ChevronRight" size="sm" class="result-chevron" />
          </button>
        </li>
      </ul>
      <p v-else class="empty">{{ t("teams.friendly.empty") }}</p>
    </AppCard>

    <LiveMatchModal
      v-if="live"
      :home-team="teamOf(live.homeId)"
      :away-team="teamOf(live.awayId)"
      :events="live.result.stats.events"
      :shootout="live.result.stats.shootout"
      :has-extra-time="!!live.result.ft"
      :subtitle="subtitle"
      :done-label="t('teams.friendly.done')"
      @finish="onLiveFinish"
      @cancel="live = null"
    />

    <MatchStatsModal
      v-if="opened"
      :home-team="teamOf(opened.homeId)"
      :away-team="teamOf(opened.awayId)"
      :result="opened.result"
      :subtitle="subtitle"
      @close="opened = null"
    />
  </div>
</template>

<style scoped>
/* Settings-style rows: one option per line, a hairline between them. */
.options {
  display: flex;
  flex-direction: column;
}

.option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  padding: var(--sp-2) 0;
  border-bottom: 1px solid var(--border-light);
}
.option:first-child {
  padding-top: 0;
}
.option-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.option-label {
  font-size: var(--fs-sm);
}
.option-hint {
  font-size: var(--fs-xs);
  color: var(--text-muted);
}

.actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--sp-2);
  margin-top: var(--sp-3);
}

.results {
  list-style: none;
  margin: var(--sp-3) 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  border-top: 1px solid var(--border-light);
}
.result {
  display: grid;
  grid-template-columns: 1fr auto 1fr auto;
  align-items: center;
  gap: var(--sp-2);
  width: 100%;
  padding: var(--sp-2) 0;
  border: none;
  border-bottom: 1px solid var(--border-light);
  background: transparent;
  color: var(--text);
  cursor: pointer;
  text-align: start;
}
.result-team {
  min-width: 0;
  overflow: hidden;
}
.result-score {
  display: flex;
  flex-direction: column;
  align-items: center;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-weight: 700;
}
.result-score small {
  font-family: var(--font-ui);
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--text-muted);
}
.result-chevron {
  color: var(--text-muted);
}

.empty {
  margin: var(--sp-2) 0 0;
  font-size: var(--fs-xs);
  color: var(--text-muted);
  text-align: center;
}
</style>
