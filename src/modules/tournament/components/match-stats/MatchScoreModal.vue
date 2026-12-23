<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue"

import { useI18n } from "vue-i18n"
import { ChartColumn, ClipboardList, PencilLine, Trash2 } from "@lucide/vue"
import { AppButton, AppMenu, AppSheet, type AppMenuItem } from "@/components/ui"
import { TeamBadge } from "@/modules/teams/components"
import MatchEventEditor from "./MatchEventEditor.vue"
import MatchScoreFields from "./MatchScoreFields.vue"
import MatchStatsModal from "./MatchStatsModal.vue"
import LiveMatchModal from "./LiveMatchModal.vue"
// Imported directly rather than through the manager barrel: ManagerTeamPanel
// opens this very modal, so pulling the barrel in here would close a cycle.
import ManagerMatchDrawer from "../manager/ManagerMatchDrawer.vue"
import type { Team } from "@/modules/teams/types"
import type { MatchResult, MatchStats } from "@/modules/tournament/types"
import {
  blankStats,
  extraTimeGoalsOf,
  dropWatchedMatch,
  pendingKey,
  stashWatchedMatch,
  statsOf,
  type WatchedMatch,
  isAggregateLevel,
  type AggregateOffset,
} from "@/engine"
import { useHaptic } from "@/composables/useHaptic"
import { useManagedFixture } from "@/modules/tournament/composables/useManagedFixture"
import { useMatchContext, watchedFrom } from "@/modules/tournament/composables/useMatchContext"

const props = withDefaults(
  defineProps<{
    homeTeam: Team | null | undefined
    awayTeam: Team | null | undefined
    result: MatchResult | null | undefined
    requiresWinner?: boolean
    subtitle?: string
    canSimulate?: boolean
    /**
     * Identifies the fixture, so a tie played out in the live window can hand
     * its events to the sweep that runs after the result is saved. Without it
     * the Live button is not offered: there would be nowhere to leave the
     * narrative, and the report would contradict what was watched.
     */
    matchId?: string
    leg?: 1 | 2
    /**
     * Leg 2 of a two-legged tie: the other leg's score, in this modal's
     * home/away frame (which is reversed vs. leg 1). When set, "level"
     * means level on aggregate, not level on this leg alone — e.g. a 1-0
     * leg 1 win followed by a 0-0 leg 2 sends the first team through
     * without a shootout.
     */
    aggregateOffset?: AggregateOffset | null
  }>(),
  { requiresWinner: false, canSimulate: true, aggregateOffset: null }
)

const emit = defineEmits<{
  close: []
  save: [home: number, away: number, penHome?: number, penAway?: number]
  clear: []
}>()

const { t } = useI18n()
const { success: hapticSuccess } = useHaptic()

const context = useMatchContext(props)
const { homeAdvantage, fatigueByTeam, rollTie, statsFor } = context
const { managedSide, canManage, managedSquads, managedTactics, managedStartingXI } =
  useManagedFixture(props, context)

const home = ref(props.result?.home ?? 0)
const away = ref(props.result?.away ?? 0)
const penHome = ref(props.result?.penHome ?? 0)
const penAway = ref(props.result?.penAway ?? 0)

/** Level check — on aggregate when aggregateOffset is set, else on this leg alone. */
function isLevel(h: number, a: number): boolean {
  return isAggregateLevel(h, a, props.aggregateOffset)
}

const pensRevealed = ref(
  !!(props.requiresWinner && props.result && isLevel(props.result.home, props.result.away))
)

watch(
  () => props.result,
  (r) => {
    home.value = r?.home ?? 0
    away.value = r?.away ?? 0
    penHome.value = r?.penHome ?? 0
    penAway.value = r?.penAway ?? 0
    pensRevealed.value = !!(props.requiresWinner && r && isLevel(r.home, r.away))
  }
)

watch([home, away], () => {
  pensRevealed.value = false
})

const isDraw = computed(() => isLevel(home.value, away.value))
const showPens = computed(() => props.requiresWinner && isDraw.value && pensRevealed.value)
const saveDisabled = computed(() => showPens.value && penHome.value === penAway.value)

const sheet = ref<InstanceType<typeof AppSheet> | null>(null)

function close() {
  sheet.value?.close()
}

/**
 * Runs once the sheet has finished its exit, whichever way it was dismissed.
 * Save commits synchronously before this, so by now the stash has either
 * been claimed or belongs to a roll the user walked away from.
 */
function onClosed() {
  if (props.matchId) dropWatchedMatch(pendingKey(props.matchId, props.leg ?? 1))
  emit("close")
}

function save() {
  // Tied + winner required, shootout not shown yet: first press just
  // records the score and reveals the shootout instead of closing.
  if (props.requiresWinner && isDraw.value && !pensRevealed.value) {
    pensRevealed.value = true
    return
  }
  if (saveDisabled.value) return
  hapticSuccess()
  if (showPens.value) emit("save", home.value, away.value, penHome.value, penAway.value)
  else emit("save", home.value, away.value)
  close()
}

/** Put a rolled result into the fields, and stash what Save cannot carry. */
function applyRoll(watched: WatchedMatch) {
  home.value = watched.home
  away.value = watched.away
  if (watched.penHome !== undefined && watched.penAway !== undefined) {
    penHome.value = watched.penHome
    penAway.value = watched.penAway
  }
  if (props.matchId && (watched.ft || watched.stats || watched.reds)) {
    stashWatchedMatch(pendingKey(props.matchId, props.leg ?? 1), watched)
  }
  // The [home, away] watcher below clears pensRevealed on every score change
  // (including this one) to force a Save press before showing the shootout —
  // override it after that flush, since this roll already decided the
  // shootout and there is nothing left to reveal on Save.
  const decided = watched.penHome !== undefined
  nextTick(() => {
    pensRevealed.value = decided
  })
}

/* Simulate used to emit straight up to the store, which committed a result
 * the instant the button was tapped — Save never got a say. It now only
 * rolls the fields locally; nothing is written until Save is pressed. */
function simulate() {
  if (!props.homeTeam || !props.awayTeam) return
  applyRoll(watchedFrom(rollTie()))
}

// ─── Watching it happen ──────────────────────────────────────────
const liveStats = ref<MatchStats | null>(null)
const liveHasExtraTime = ref(false)
const liveIsReplay = ref(false)
/** What the live window will hand back on finish. Null for a replay. */
const liveWatched = ref<WatchedMatch | null>(null)

const canWatch = computed(
  () =>
    props.canSimulate && !props.result && !!props.matchId && !!props.homeTeam && !!props.awayTeam
)
const canReplay = computed(() => !!props.result?.stats)

function watchLive() {
  if (!props.homeTeam || !props.awayTeam) return
  const decision = rollTie()
  const stats = statsFor(decision)

  liveWatched.value = { ...watchedFrom(decision), stats }
  liveHasExtraTime.value = !!decision.result.ft
  liveIsReplay.value = false
  liveStats.value = stats
}

/** A match already on record plays back from its own events — nothing is rolled. */
function replay() {
  const stats = statsOf(props.result)
  if (!stats) return
  liveWatched.value = null
  liveHasExtraTime.value = !!props.result?.ft
  liveIsReplay.value = true
  liveStats.value = stats
}

function closeLive() {
  liveStats.value = null
  liveWatched.value = null
}

// ─── Editing it minute by minute ─────────────────────────────────
/** The report the editor opens on; null while the editor is closed. */
const editorBase = ref<MatchStats | null>(null)
const editorExtraTime = ref(false)

/** Needs the fixture id for the same reason Live does: the edited report rides the stash. */
const canEdit = computed(
  () => props.canSimulate && !!props.matchId && !!props.homeTeam && !!props.awayTeam
)

/**
 * Start from the saved report if there is one. Otherwise from a generated one
 * that fits the score as it stands — or, with nothing entered yet, from just
 * the starting elevens, so an empty match is built up from the first goal.
 */
function openEditor() {
  if (!props.homeTeam || !props.awayTeam) return
  editorExtraTime.value = !!props.result?.ft
  const stored = statsOf(props.result)
  if (stored) {
    editorBase.value = stored
    return
  }
  const current: MatchResult = props.result ?? {
    home: home.value,
    away: away.value,
    ...(showPens.value ? { penHome: penHome.value, penAway: penAway.value } : {}),
  }
  const extraTimeGoals = extraTimeGoalsOf(current)
  const generated = statsFor({ result: current, ...(extraTimeGoals ? { extraTimeGoals } : {}) })
  editorBase.value =
    props.result || current.home || current.away ? generated : blankStats(generated)
}

function onEditorApply(watched: WatchedMatch) {
  editorBase.value = null
  applyRoll(watched)
}

// ─── Managing it yourself ────────────────────────────────────────
const managing = ref(false)

function manage() {
  if (!canManage.value) return
  managing.value = true
}

/**
 * A managed match is already decided in full — including any shootout the
 * engine ran itself — so there is nothing left for the user to confirm.
 * It commits the moment the final whistle goes, the same way the ordinary
 * two-step "reveal the shootout, then Save" flow never applied to it.
 */
function onManagedFinish(watched: WatchedMatch) {
  managing.value = false
  home.value = watched.home
  away.value = watched.away
  if (watched.penHome !== undefined && watched.penAway !== undefined) {
    penHome.value = watched.penHome
    penAway.value = watched.penAway
  }
  if (props.matchId && (watched.ft || watched.stats || watched.reds)) {
    stashWatchedMatch(pendingKey(props.matchId, props.leg ?? 1), watched)
  }
  hapticSuccess()
  if (watched.penHome !== undefined && watched.penAway !== undefined) {
    emit("save", home.value, away.value, penHome.value, penAway.value)
  } else {
    emit("save", home.value, away.value)
  }
  close()
}

function onLiveFinish() {
  const watched = liveWatched.value
  closeLive()
  if (watched) applyRoll(watched)
}

function clear() {
  emit("clear")
  close()
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === "Enter") save()
}

/* The report describes the result that was actually committed, so it is
 * offered only for a saved score — never for digits still being typed. */
const showStats = ref(false)
const canShowStats = computed(() => !!props.result?.stats)

type MoreKey = "stats" | "edit" | "clear"

/** Everything but watching, simulating and saving waits behind the ⋯ menu. */
const moreItems = computed(() => {
  const items: AppMenuItem<MoreKey>[] = []
  if (canShowStats.value) {
    items.push({ key: "stats", label: t("matchStats.title"), icon: ChartColumn })
  }
  if (canEdit.value && !canManage.value) {
    items.push({ key: "edit", label: t("matchEditor.open"), icon: PencilLine })
  }
  if (props.result) {
    items.push({ key: "clear", label: t("matchScore.clear"), icon: Trash2, danger: true })
  }
  return items
})

function onMore(key: MoreKey) {
  if (key === "stats") showStats.value = true
  else if (key === "edit") openEditor()
  else clear()
}
</script>

<template>
  <AppSheet ref="sheet" @close="onClosed" @keydown="onKeydown">
    <template #title>
      <span class="ms-title">
        {{ t("common.setResult") }}
        <span v-if="subtitle" class="ms-subtitle">{{ subtitle }}</span>
      </span>
    </template>

    <!-- A managed fixture is played, not typed in — the only thing on offer
         is the drawer that plays it out; it commits itself on the final
         whistle, so there is nothing here to simulate, watch, or hand-enter. -->
    <div v-if="canManage" class="ms-manage-prompt">
      <div class="ms-mp-fixture">
        <TeamBadge :team="homeTeam" :size="24" reverse />
        <span class="ms-mp-vs">{{ t("common.vs") }}</span>
        <TeamBadge :team="awayTeam" :size="24" />
      </div>
      <AppButton variant="tonal" size="md" @click="manage">
        <ClipboardList :size="16" />
        {{ t("manager.match.manage") }}
      </AppButton>
    </div>

    <MatchScoreFields
      v-else
      v-model:home="home"
      v-model:away="away"
      v-model:pen-home="penHome"
      v-model:pen-away="penAway"
      :home-team="homeTeam"
      :away-team="awayTeam"
      :show-pens="showPens"
      :pens-tied="saveDisabled"
    />

    <div v-if="!canManage || moreItems.length" class="ms-footer">
      <div class="ms-acts">
        <AppButton
          v-if="(canWatch || canReplay) && !canManage"
          class="ms-act"
          @click="canReplay ? replay() : watchLive()"
        >
          {{ canReplay ? t("liveMatch.replay") : t("liveMatch.watch") }}
        </AppButton>
        <AppButton v-if="canSimulate && !canManage" class="ms-act" @click="simulate">
          {{ t("matchScore.simulate") }}
        </AppButton>
        <AppMenu
          v-if="moreItems.length"
          :items="moreItems"
          :label="t('tournament.header.more')"
          @select="onMore"
        />
      </div>
      <AppButton
        v-if="!canManage"
        variant="filled"
        size="md"
        block
        :disabled="saveDisabled"
        @click="save"
      >
        {{ t("common.save") }}
      </AppButton>
    </div>
  </AppSheet>

  <LiveMatchModal
    v-if="liveStats"
    :home-team="homeTeam"
    :away-team="awayTeam"
    :events="liveStats.events"
    :shootout="liveStats.shootout"
    :has-extra-time="liveHasExtraTime"
    :subtitle="subtitle"
    :replay="liveIsReplay"
    @finish="onLiveFinish"
    @cancel="closeLive"
  />

  <MatchEventEditor
    v-if="editorBase"
    :home-team="homeTeam"
    :away-team="awayTeam"
    :base="editorBase"
    :extra-time="editorExtraTime"
    :requires-winner="requiresWinner"
    :aggregate-offset="aggregateOffset"
    :subtitle="subtitle"
    @apply="onEditorApply"
    @close="editorBase = null"
  />

  <ManagerMatchDrawer
    v-if="managing && managedSide && homeTeam && awayTeam"
    :home-team="homeTeam"
    :away-team="awayTeam"
    :home-squad="managedSquads.home"
    :away-squad="managedSquads.away"
    :managed-side="managedSide"
    :tactics="managedTactics"
    :starting-xi="managedStartingXI"
    :home-fatigue="fatigueByTeam.home"
    :away-fatigue="fatigueByTeam.away"
    :requires-winner="requiresWinner"
    :aggregate-offset="aggregateOffset"
    :home-advantage="homeAdvantage"
    :subtitle="subtitle"
    @finish="onManagedFinish"
    @cancel="managing = false"
  />

  <MatchStatsModal
    v-if="showStats && result"
    :home-team="homeTeam"
    :away-team="awayTeam"
    :result="result"
    :subtitle="subtitle"
    @close="showStats = false"
  />
</template>

<style scoped>
.ms-title {
  font-family: var(--font-ui);
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--text);
  display: flex;
  align-items: baseline;
  gap: var(--sp-2);
}
.ms-subtitle {
  font-size: var(--fs-xs);
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--text-muted);
  text-transform: none;
}

.ms-manage-prompt {
  padding: var(--sp-4) var(--sp-3);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-4);
}
.ms-mp-fixture {
  width: 100%;
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}
.ms-mp-vs {
  font-size: var(--fs-xs);
  color: var(--text-muted);
}

.ms-footer {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  padding: var(--sp-2) var(--sp-3) calc(var(--sp-3) + var(--safe-bottom));
}
.ms-acts {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--sp-2);
}
.ms-act {
  flex: 1;
  min-width: 0;
}
</style>
