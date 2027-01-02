<script setup lang="ts">
/**
 * The manager tab: everything about the side the user is in charge of,
 * in one place — the fixture that is his to play, the tactics it is played
 * with, and the way out.
 *
 * Replaces the old top-of-page banner: that banner only had room for the
 * next fixture, so tactics lived on the settings page instead, a tap and a
 * page-load away from the match they applied to.
 */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { AppButton, AppButtonGroup, AppCard, AppEmptyState, AppField, AppSelect } from "@/shared/ui"
import { teamColorVars } from "@/shared/constants/tournamentColors"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import MatchScoreModal from "@/features/match/components/MatchScoreModal.vue"
import ManagerCareerCard from "./ManagerCareerCard.vue"
import ManagerOpponentCard from "./ManagerOpponentCard.vue"
import ManagerSeasonSummary from "./ManagerSeasonSummary.vue"
import ManagerLineupPitch from "./ManagerLineupPitch.vue"
import ManagerLineupSlotSheet from "./ManagerLineupSlotSheet.vue"
import { useTournamentStore } from "@/data/tournament/store"
import { useTeamsStore } from "@/data/teams/store"
import { legOf, nextManagedFixture } from "@/domain/manager/managerFixtures"
import { managerStatus } from "@/domain/manager/managerStatus"
import { useEngineLabels } from "@/shared/composables/useEngineLabels"
import { useManagerLineup } from "../composables/useManagerLineup"
import { useManagerStatusChips } from "../composables/useManagerStatusChips"
import {
  DEFAULT_FORMATION,
  FORMATION_LIST,
  MORALE_STEP,
  PLAY_STYLES,
  computeMoraleAdjustments,
  fixtureRefOf,
  isMoraleFactorEnabled,
  leg2Offset,
} from "@/domain"
import type { Formation, PlayStyle } from "@/domain/types/team"
import type { MatchEntry } from "@/domain"

const props = defineProps<{ tournamentId: string }>()

const { t } = useI18n()
const { engineLabel } = useEngineLabels()

const store = useTournamentStore()
const teamsStore = useTeamsStore()
const chipsFor = useManagerStatusChips()

const tournament = computed(() => store.tournaments.find((x) => x.id === props.tournamentId))
const manager = computed(() => tournament.value?.manager)
const managedTeam = computed(() =>
  teamsStore.teams.find((tm) => tm.id === tournament.value?.manager?.teamId)
)

// ─── Status ──────────────────────────────────────────────────────
const status = computed(() => (tournament.value ? managerStatus(tournament.value) : null))

const statusChips = computed(() => chipsFor(status.value))

/**
 * With no fixture to hand over: still in it and waiting on a draw or on the
 * other half of the bracket, or genuinely done for the season.
 */
const emptyMessage = computed(() => {
  const s = status.value
  if (s?.kind === "table" && s.state === "qualified") return t("manager.panel.awaitingDraw")
  if (s?.kind === "knockout" && s.state === "alive") return t("manager.panel.awaitingOpponent")
  return t("manager.panel.allPlayed")
})

// ─── Next fixture ────────────────────────────────────────────────
const fixture = computed<MatchEntry | null>(() =>
  tournament.value ? nextManagedFixture(tournament.value) : null
)

/**
 * The fixture the open match modal is about, pinned when it opens. Saving
 * moves `fixture` on to the next match while the sheet is still animating
 * shut — bound to that, the modal would swap to a match nobody asked for.
 */
const playing = ref<MatchEntry | null>(null)
const shown = computed(() => playing.value ?? fixture.value)

const homeTeam = computed(() => teamsStore.teams.find((tm) => tm.id === shown.value?.homeId))
const awayTeam = computed(() => teamsStore.teams.find((tm) => tm.id === shown.value?.awayId))

const stageLabel = computed(() => {
  const src = shown.value?.source
  if (!src) return ""
  if (src.kind === "group") return engineLabel(src.groupName)
  if (src.kind === "league")
    return src.tierName
      ? `${src.tierName} · ${engineLabel(src.matchdayName)}`
      : engineLabel(src.matchdayName)
  if (src.kind === "third-place") return t("rounds.thirdPlace")
  return engineLabel(src.roundName)
})

/** A knockout tie has to produce a winner — except in the first leg of two. */
const requiresWinner = computed(() => {
  const entry = shown.value
  if (!entry) return false
  if (entry.source.kind !== "knockout" && entry.source.kind !== "third-place") return false
  return !entry.isDoubleLeg || legOf(entry) === 2
})

/** Leg 2 counts the first leg, flipped into this leg's home/away frame. */
const aggregateOffset = computed(() => {
  const entry = shown.value
  if (!entry || legOf(entry) !== 2) return null
  return leg2Offset(entry.match)
})

function save(home: number, away: number, penHome?: number, penAway?: number) {
  const entry = playing.value
  if (!entry) return
  const t = store.getById(props.tournamentId)
  const fixture = t && fixtureRefOf(t, entry)
  if (fixture) store.setManagedResult(t.id, fixture, { home, away, penHome, penAway })
}

function closeMatch() {
  playing.value = null
}

// ─── Tactics ─────────────────────────────────────────────────────
const formationOptions = computed(() => FORMATION_LIST.map((value) => ({ value, label: value })))
const styleOptions = computed(() =>
  PLAY_STYLES.map((value) => ({ value, label: t(`coach.styles.${value}`) }))
)

const formation = computed({
  get: () => manager.value?.formation ?? DEFAULT_FORMATION,
  set: (value: Formation) => store.setManagerTactics(props.tournamentId, { formation: value }),
})

const style = computed({
  get: () => manager.value?.style ?? "balanced",
  set: (value: PlayStyle) => store.setManagerTactics(props.tournamentId, { style: value }),
})

/** The side across from the manager in his next match. */
const opponent = computed(() => {
  const entry = fixture.value
  if (!entry || !manager.value) return undefined
  const id = entry.homeId === manager.value.teamId ? entry.awayId : entry.homeId
  return teamsStore.teams.find((tm) => tm.id === id)
})

function standDown() {
  store.setManagerTeam(props.tournamentId, null)
}

// ─── Starting XI ─────────────────────────────────────────────────
const {
  squad,
  playerById,
  slots,
  lineupIds,
  unavailableSlotIndexes,
  managedHistory,
  fatigueByPlayer,
  fatigueSlotValues,
  missingCount,
  lineupReady,
  activeSlot,
  activeSlotCandidates,
  openSlot,
  closeSlot,
  assignSlot,
  clearSlot,
} = useManagerLineup(() => props.tournamentId)

// ─── Morale ──────────────────────────────────────────────────────
/** The team's own current streak, ±. Zero when off or nothing has been played. */
const moraleAdjustment = computed(() => {
  if (!manager.value || !isMoraleFactorEnabled()) return 0
  const teamId = manager.value.teamId
  return computeMoraleAdjustments([teamId], managedHistory.value).get(teamId) ?? 0
})

/**
 * A face for the team's current streak — how many `MORALE_STEP`s deep it is,
 * not just its sign, so a two-game run reads calmer than a five-game one.
 */
const moraleEmoji = computed(() => {
  const steps = Math.round(moraleAdjustment.value / MORALE_STEP)
  if (steps >= 3) return "🔥"
  if (steps >= 1) return "🙂"
  if (steps <= -3) return "🥶"
  if (steps <= -1) return "😟"
  return ""
})

function open11() {
  if (!lineupReady.value || !fixture.value) return
  playing.value = fixture.value
}
</script>

<template>
  <div v-if="manager && managedTeam" class="mp">
    <section class="mp-hero" :style="teamColorVars(managedTeam)">
      <div class="mp-head">
        <strong>{{ fixture ? stageLabel : managedTeam.name }}</strong>
        <span v-if="moraleAdjustment !== 0" class="mp-pill">
          {{ moraleEmoji }} {{ t("manager.morale.label") }}
        </span>
      </div>

      <template v-if="fixture">
        <div class="mp-fixture">
          <span class="mp-side">
            <TeamCrest v-if="homeTeam" :team="homeTeam" :size="64" />
            {{ homeTeam?.name }}
          </span>
          <span class="mp-vs">{{ t("common.vs") }}</span>
          <span class="mp-side">
            <TeamCrest v-if="awayTeam" :team="awayTeam" :size="64" />
            {{ awayTeam?.name }}
          </span>
        </div>
        <div v-if="statusChips.length" class="mp-status">
          <span v-for="chip in statusChips" :key="chip.label" class="mp-pill">
            {{ chip.label }}
          </span>
        </div>
        <button type="button" class="mp-play" :disabled="!lineupReady" @click="open11">
          {{ t("manager.banner.play") }}
        </button>
        <p v-if="!lineupReady" class="mp-note">
          {{ t("manager.lineup.incomplete", { n: missingCount }) }}
        </p>
      </template>
      <template v-else>
        <div class="mp-idle">
          <TeamCrest :team="managedTeam" :size="56" />
          <div class="mp-status">
            <span v-for="chip in statusChips" :key="chip.label" class="mp-pill">
              {{ chip.label }}
            </span>
          </div>
        </div>
        <p v-if="!tournament?.winnerId" class="mp-note">{{ emptyMessage }}</p>
      </template>
    </section>

    <ManagerSeasonSummary v-if="!fixture && tournament?.winnerId" :tournament="tournament" />

    <ManagerOpponentCard
      v-if="tournament && fixture && opponent"
      :tournament="tournament"
      :fixture="fixture"
      :opponent="opponent"
      :tactics="{ formation, style }"
    />

    <AppCard padding="md">
      <template #title>{{ t("manager.panel.tactics") }}</template>
      <div class="mp-tactics">
        <AppField layout="stack" :label="t('coach.form.formation')">
          <AppSelect v-model="formation" :options="formationOptions" />
        </AppField>
        <AppField layout="stack" :label="t('coach.form.style')">
          <AppButtonGroup v-model="style" :options="styleOptions" block />
        </AppField>
      </div>
    </AppCard>

    <AppCard padding="md">
      <template #title>
        {{ t("manager.lineup.title") }}
      </template>
      <template #actions>
        <span class="mp-count">{{ t("manager.lineup.count", { n: lineupIds.size }) }}</span>
      </template>

      <AppEmptyState v-if="!squad.length" :title="t('manager.lineup.noSquad')" />
      <ManagerLineupPitch
        v-else
        :slots="slots"
        :player-by-id="playerById"
        :team-color="managedTeam.color"
        :unavailable-slot-indexes="unavailableSlotIndexes"
        :fatigue-slot-values="fatigueSlotValues"
        @tap-slot="openSlot"
      />
      <p class="mp-hint">{{ t("manager.lineup.hint") }}</p>
    </AppCard>

    <ManagerCareerCard v-if="tournament" :tournament="tournament" />

    <ManagerLineupSlotSheet
      v-if="activeSlot"
      :position="activeSlot.position"
      :squad="activeSlotCandidates"
      :current-player-id="activeSlot.playerId"
      :fatigue-by-player="fatigueByPlayer"
      @select="assignSlot"
      @clear="clearSlot"
      @close="closeSlot"
    />

    <div class="mp-footer">
      <AppButton variant="text" size="xs" class="mp-stand-down" @click="standDown">
        {{ t("manager.settings.standDown") }}
      </AppButton>
    </div>

    <MatchScoreModal
      v-if="playing"
      :home-team="homeTeam"
      :away-team="awayTeam"
      :result="playing.result"
      :requires-winner="requiresWinner"
      :subtitle="stageLabel"
      :match-id="playing.match.id"
      :leg="legOf(playing)"
      :aggregate-offset="aggregateOffset"
      @save="save"
      @close="closeMatch"
    />
  </div>
</template>

<style scoped>
.mp {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  padding-bottom: var(--sp-3);
}

/* ── Hero: what's next, in the side's own colour ── */
.mp-hero {
  display: grid;
  gap: var(--sp-4);
  padding: var(--sp-4);
  border-radius: var(--radius-lg);
  --crest-ring: var(--t-ink);
  background: var(--t-color);
  color: var(--t-ink);
}
.mp-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-2);
  min-height: 28px;
}
.mp-pill {
  padding: var(--sp-1) 10px;
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--t-ink) 14%, transparent);
  font-size: var(--fs-sm);
  font-weight: 600;
}
.mp-status {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--sp-1-5);
}
.mp-fixture {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: var(--sp-2);
  font-size: 17px;
  font-weight: 600;
  text-align: center;
}
.mp-side {
  display: grid;
  justify-items: center;
  gap: var(--sp-2);
  overflow-wrap: anywhere;
}
.mp-vs {
  font-size: var(--fs-base);
  font-weight: 500;
}
.mp-idle {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}
.mp-idle .mp-status {
  justify-content: flex-start;
}
.mp-play,
.mp-play:hover {
  justify-content: center;
  width: 100%;
  height: 52px;
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--t-accent);
  box-shadow: none;
  color: var(--t-accent-ink);
  font-size: var(--fs-md);
}
.mp-play:focus-visible {
  outline: 2px solid var(--t-ink);
  outline-offset: 2px;
}
.mp-note {
  margin: 0;
  text-align: center;
  font-size: var(--fs-sm);
}

/* ── Tactics ── */
.mp-tactics {
  display: grid;
  grid-template-columns: minmax(120px, 1fr) 2fr;
  gap: var(--sp-3);
  align-items: start;
}

/* ── Lineup ── */
.mp-count,
.mp-hint {
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
.mp-hint {
  margin: var(--sp-2) 0 0;
}

.mp-footer {
  display: flex;
  justify-content: center;
}
.mp-stand-down {
  color: var(--danger);
}

@media (max-width: 600px) {
  .mp-tactics {
    grid-template-columns: 1fr;
  }
}
</style>
