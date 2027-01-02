<script setup lang="ts">
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { ChartColumn, ClipboardList, PencilLine, Trash2 } from "@lucide/vue"
import { AppButton, AppMenu, AppSheet, type AppMenuItem } from "@/shared/ui"
import TeamBadge from "@/features/teams/components/TeamBadge.vue"
import MatchEventEditor from "./MatchEventEditor.vue"
import MatchScoreFields from "./MatchScoreFields.vue"
import MatchStatsModal from "./MatchStatsModal.vue"
import LiveMatchModal from "./LiveMatchModal.vue"
import ManagerMatchDrawer from "./ManagerMatchDrawer.vue"
import type { Team } from "@/domain/types/team"
import type { MatchResult } from "@/domain/types/tournament"
import type { AggregateOffset, WatchedMatch } from "@/domain"
import { useHaptic } from "@/shared/composables/useHaptic"
import { useManagedFixture } from "../composables/useManagedFixture"
import { useMatchContext, watchedFrom } from "../composables/useMatchContext"
import { useMatchEditor } from "../composables/useMatchEditor"
import { useScoreFields } from "../composables/useScoreFields"
import { useWatchMatch } from "../composables/useWatchMatch"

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
const { homeAdvantage, fatigueByTeam, rollTie } = context
const { managedSide, canManage, managedSquads, managedTactics, managedStartingXI } =
  useManagedFixture(props, context)

const score = useScoreFields(props)
const { home, away, penHome, penAway, showPens, pensTied } = score
const { live, canWatch, canReplay, watchNew, replay, closeLive } = useWatchMatch(props, context)
const { editorBase, canEdit, openEditor, closeEditor } = useMatchEditor(
  props,
  context,
  score.current
)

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
  score.dropStash()
  emit("close")
}

function commit({ home, away, penHome, penAway }: MatchResult) {
  hapticSuccess()
  if (penHome !== undefined && penAway !== undefined) emit("save", home, away, penHome, penAway)
  else emit("save", home, away)
  close()
}

function save() {
  // Tied + winner required, shootout not shown yet: first press just
  // records the score and reveals the shootout instead of closing.
  if (score.needsPens.value) score.revealPens()
  else if (!pensTied.value) commit(score.current())
}

/* Simulate used to emit straight up to the store, which committed a result
 * the instant the button was tapped — Save never got a say. It now only
 * rolls the fields locally; nothing is written until Save is pressed. */
function simulate() {
  if (!props.homeTeam || !props.awayTeam) return
  score.fill(watchedFrom(rollTie()))
}

function onLiveFinish() {
  const watched = closeLive()
  if (watched) score.fill(watched)
}

function onEditorApply(watched: WatchedMatch) {
  closeEditor()
  score.fill(watched)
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
  score.fill(watched)
  commit(watched)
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
      :pens-tied="pensTied"
    />

    <div v-if="!canManage || moreItems.length" class="ms-footer">
      <div class="ms-acts">
        <AppButton
          v-if="(canWatch || canReplay) && !canManage"
          class="ms-act"
          @click="canReplay ? replay() : watchNew()"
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
        :disabled="pensTied"
        @click="save"
      >
        {{ t("common.save") }}
      </AppButton>
    </div>
  </AppSheet>

  <LiveMatchModal
    v-if="live"
    :home-team="homeTeam"
    :away-team="awayTeam"
    :events="live.stats.events"
    :shootout="live.stats.shootout"
    :has-extra-time="live.hasExtraTime"
    :subtitle="subtitle"
    :replay="!live.watched"
    @finish="onLiveFinish"
    @cancel="closeLive"
  />

  <MatchEventEditor
    v-if="editorBase"
    :home-team="homeTeam"
    :away-team="awayTeam"
    :base="editorBase"
    :extra-time="!!result?.ft"
    :requires-winner="requiresWinner"
    :aggregate-offset="aggregateOffset"
    :subtitle="subtitle"
    @apply="onEditorApply"
    @close="closeEditor"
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
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: var(--sp-2);
  font-size: var(--fs-lg);
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.2;
}
.ms-subtitle {
  font-size: var(--fs-sm);
  font-weight: 500;
  letter-spacing: 0;
  color: var(--text-muted);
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
.ms-footer :deep(.btn) {
  border-radius: var(--radius-pill);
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
