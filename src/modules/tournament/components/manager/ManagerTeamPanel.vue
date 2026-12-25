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
import { Users } from "@lucide/vue"
import {
  AppButton,
  AppButtonGroup,
  AppCard,
  AppChip,
  AppEmptyState,
  AppField,
  AppSelect,
} from "@/components/ui"
import { TeamBadge } from "@/modules/teams/components"
import MatchScoreModal from "../match-stats/MatchScoreModal.vue"
import ManagerCareerCard from "./ManagerCareerCard.vue"
import ManagerOpponentCard from "./ManagerOpponentCard.vue"
import ManagerSeasonSummary from "./ManagerSeasonSummary.vue"
import ManagerLineupPitch from "./ManagerLineupPitch.vue"
import ManagerLineupSlotSheet from "./ManagerLineupSlotSheet.vue"
import { useTournamentStore } from "@/modules/tournament/store"
import { useTeamsStore } from "@/modules/teams/store"
import { legOf, nextManagedFixture } from "@/modules/tournament/utils/managerFixtures"
import { managerStatus } from "@/modules/tournament/utils/managerStatus"
import { useEngineLabels } from "@/composables/useEngineLabels"
import { useManagerLineup } from "@/modules/tournament/composables/useManagerLineup"
import { useManagerStatusChips } from "@/modules/tournament/composables/useManagerStatusChips"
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
    <section class="mp-hero" :style="{ '--team': managedTeam.color }">
      <div class="mp-hero-head">
        <TeamBadge :team="managedTeam" :size="30" class="mp-hero-team" />
        <AppChip
          v-if="moraleAdjustment !== 0"
          square
          :variant="moraleAdjustment > 0 ? 'success' : 'danger'"
        >
          {{ moraleEmoji }} {{ t("manager.morale.label") }}
        </AppChip>
      </div>

      <div v-if="statusChips.length" class="mp-status">
        <AppChip
          v-for="chip in statusChips"
          :key="chip.label"
          square
          size="sm"
          :variant="chip.variant"
        >
          {{ chip.label }}
        </AppChip>
      </div>

      <div class="mp-next">
        <template v-if="fixture">
          <div class="mp-next-label">
            {{ t("manager.panel.nextMatch") }}
            <span class="mp-next-stage">· {{ stageLabel }}</span>
          </div>
          <div class="mp-fixture-row">
            <TeamBadge :team="homeTeam" :size="24" reverse class="mp-side" />
            <span class="mp-vs">{{ t("common.vs") }}</span>
            <TeamBadge :team="awayTeam" :size="24" class="mp-side" />
          </div>
          <AppButton variant="filled" block :disabled="!lineupReady" @click="open11">
            {{ t("manager.banner.play") }}
          </AppButton>
          <p v-if="!lineupReady" class="mp-fixture-hint">
            {{ t("manager.lineup.incomplete", { n: missingCount }) }}
          </p>
        </template>
        <ManagerSeasonSummary v-else-if="tournament?.winnerId" :tournament="tournament" />
        <p v-else class="mp-empty">{{ emptyMessage }}</p>
      </div>
    </section>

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
        <Users :size="15" class="mp-icon" />
        {{ t("manager.lineup.title") }}
      </template>
      <template #actions>
        <AppChip size="xs" square :variant="lineupReady ? 'accent' : undefined">
          {{ t("manager.lineup.count", { n: lineupIds.size }) }}
        </AppChip>
      </template>

      <p class="mp-lineup-hint">{{ t("manager.lineup.hint") }}</p>

      <AppEmptyState v-if="!squad.length" :title="t('manager.lineup.noSquad')" />
      <ManagerLineupPitch
        v-else
        class="mp-pitch"
        :slots="slots"
        :player-by-id="playerById"
        :team-color="managedTeam.color"
        :unavailable-slot-indexes="unavailableSlotIndexes"
        :fatigue-slot-values="fatigueSlotValues"
        @tap-slot="openSlot"
      />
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
  gap: var(--sp-3);
  padding-bottom: var(--sp-3);
}

/* ── Hero: who you are, where you stand, what's next ── */
.mp-hero {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  padding: var(--sp-4);
  border: 1px solid color-mix(in srgb, var(--team, var(--accent)) 35%, var(--border-light));
  border-radius: var(--radius-lg);
  background:
    linear-gradient(
      135deg,
      color-mix(in srgb, var(--team, var(--accent)) 14%, transparent),
      transparent 60%
    ),
    var(--surface);
  box-shadow: var(--elev-1);
}

.mp-hero-head {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.mp-hero-team {
  min-width: 0;
}
.mp-hero-team :deep(.name) {
  font-size: var(--fs-lg);
}

.mp-status {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2);
}

.mp-next {
  padding-top: var(--sp-3);
  border-top: 1px solid var(--border-light);
}

.mp-next-label {
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--text-muted);
}
.mp-next-stage {
  font-weight: 500;
  letter-spacing: normal;
  text-transform: none;
}

.mp-fixture-row {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: var(--sp-3);
  padding: var(--sp-3) 0;
}

.mp-side {
  min-width: 0;
}

.mp-vs {
  font-size: var(--fs-xs);
  color: var(--text-muted);
}

.mp-fixture-hint,
.mp-empty {
  margin: var(--sp-2) 0 0;
  text-align: center;
  font-size: var(--fs-xs);
  color: var(--text-muted);
}

/* ── Tactics ── */
.mp-tactics {
  display: grid;
  grid-template-columns: minmax(120px, 1fr) 2fr;
  gap: var(--sp-3);
  align-items: start;
}

/* ── Lineup ── */
.mp-icon {
  color: var(--accent);
}

.mp-lineup-hint {
  margin: 0 0 var(--sp-2);
  font-size: var(--fs-sm);
  color: var(--text-muted);
}

.mp-pitch {
  margin-bottom: var(--sp-1);
}

.mp-footer {
  display: flex;
  justify-content: center;
}
.mp-stand-down {
  color: var(--danger);
}

@media (max-width: 600px) {
  .mp-hero {
    padding: var(--sp-3);
  }
  .mp-tactics {
    grid-template-columns: 1fr;
  }
}
</style>
