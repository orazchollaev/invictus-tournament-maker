<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, ref, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useI18n } from "vue-i18n"

// Single files, not the folder barrels: a barrel pulls in everything it
// lists (the phases one brings the whole @vue-flow graph editor), and this page
// is opened for every tournament. What only opens on a tap loads on that tap.
import BracketPanel from "@/modules/tournament/components/bracket/BracketPanel.vue"
import GroupStage from "@/modules/tournament/components/group/GroupStage.vue"
import WildcardRankings from "@/modules/tournament/components/group/WildcardRankings.vue"
import LeagueView from "@/modules/tournament/components/league/LeagueView.vue"
import FixturesPanel from "@/modules/tournament/components/fixture/FixturesPanel.vue"
import ParticipantsTable from "@/modules/tournament/components/participants/ParticipantsTable.vue"
import TournamentStats from "@/modules/tournament/components/stats/TournamentStats.vue"
import { AppCard, AppModal, AppSubTabBar, AppSwipeView } from "@/components/ui"
import DetailHeader from "../components/detail/DetailHeader.vue"
import DetailPhaseTabs from "../components/detail/DetailPhaseTabs.vue"
import { phaseIdOf, type MainTab } from "../components/detail/types"
import {
  advancablePhases,
  directPromotionCountFor,
  promotionPlayoffOf,
  promotionPlayoffRange,
  relegationCountFor,
} from "@/engine"
import { phaseTournamentView } from "../utils/phaseView"
import ManagerTeamPanel from "../components/manager/ManagerTeamPanel.vue"
import PhasePanel from "../components/phases/PhasePanel.vue"
import LinkedEntrantsNote from "../components/new-season/LinkedEntrantsNote.vue"
import type { ShareImageFormat, ShareImageKind } from "../types"
import { hasPendingManagedFixture } from "../utils/managerFixtures"
import { useTournamentDetail } from "../composables/useTournamentDetail"
import { useTournamentTabs } from "../composables/useTournamentTabs"
import { useTournamentCeremonies } from "../composables/useTournamentCeremonies"
import { useFillViewportHeight } from "@/composables/useFillViewportHeight"
import { provideManagedTeam } from "@/composables/useManagedTeam"
import { showAlert } from "@/composables/useDialog"
import { hasOpenOverlay } from "@/composables/useBackStack"
import { useTournamentEnd } from "../composables/useTournamentEnd"

const GroupDraw = defineAsyncComponent(
  () => import("@/modules/tournament/components/group/GroupDraw.vue")
)
const ManualDraw = defineAsyncComponent(
  () => import("@/modules/tournament/components/draw/ManualDraw.vue")
)
const PlayoffManualDraw = defineAsyncComponent(
  () => import("@/modules/tournament/components/draw/PlayoffManualDraw.vue")
)
const DrawCeremony = defineAsyncComponent(
  () => import("@/modules/tournament/components/draw-ceremony/DrawCeremony.vue")
)
const NewSeasonRelegationModal = defineAsyncComponent(
  () => import("@/modules/tournament/components/new-season/NewSeasonRelegationModal.vue")
)
const DetailMultiTierModal = defineAsyncComponent(
  () => import("../components/detail/DetailMultiTierModal.vue")
)
const MonteCarloSheet = defineAsyncComponent(
  () => import("../components/detail/MonteCarloSheet.vue")
)
const ManagerTeamPickerModal = defineAsyncComponent(
  () => import("../components/manager/ManagerTeamPickerModal.vue")
)
const PhaseEntrantsModal = defineAsyncComponent(
  () => import("../components/phases/PhaseEntrantsModal.vue")
)
const ShareImageSheet = defineAsyncComponent(
  () => import("../components/poster/ShareImageSheet.vue")
)
const TournamentPosterExport = defineAsyncComponent(
  () => import("../components/poster/TournamentPosterExport.vue")
)
const PredictionsPanel = defineAsyncComponent(
  () => import("../components/predictions/PredictionsPanel.vue")
)
const AwardsSheet = defineAsyncComponent(() => import("../components/awards/AwardsSheet.vue"))
const FixtureCalendarSheet = defineAsyncComponent(
  () => import("../components/fixture/FixtureCalendarSheet.vue")
)
const TransfersSheet = defineAsyncComponent(
  () => import("../components/transfers/TransfersSheet.vue")
)

const { t: trns } = useI18n()
const router = useRouter()
const route = useRoute()

const {
  store,
  allTeams,
  tournament,
  seasons,
  switchSeason,
  startNewSeason,
  startNewLeagueSeason,
  hasAnyResults,
} = useTournamentDetail()

// Every badge and card under this page picks the managed side out on its own.
provideManagedTeam(() => tournament.value?.manager?.teamId)

const saving = ref(false)
const unsaved = computed(() => !!tournament.value && store.hasUnsaved(tournament.value.id))

async function onSave() {
  if (!tournament.value || saving.value) return
  saving.value = true
  try {
    if (!(await store.saveNow(tournament.value.id))) await showAlert(trns("tournament.saveFailed"))
  } finally {
    saving.value = false
  }
}

const isFinished = computed(
  () => !!tournament.value && store.isTournamentFinished(tournament.value.id)
)

const { onTournamentFinished } = useTournamentEnd()

// Only the moment it flips to finished, not opening one that was already done,
// nor switching to a finished season (the page is reused across ids).
watch([() => tournament.value?.id, isFinished], ([id, done], [oldId, wasDone]) => {
  if (id === oldId && done && !wasDone) {
    endPending = true
    // The awards follow the celebration, once the confetti has had its moment.
    // Something else already on screen keeps them for the header button
    // rather than stacking a second sheet on top of it.
    setTimeout(() => {
      if (tournament.value?.id === id && isFinished.value && !hasOpenOverlay())
        showAwards.value = true
      else runTournamentEnd()
    }, AWARDS_DELAY_MS)
  }
})

/**
 * Managing a side means managing all of its matches, so "simulate everything"
 * stays out of reach while one of them is outstanding. The store refuses it
 * either way — this is only so the button says why.
 */
const managerBlocked = computed(
  () => !!tournament.value?.manager && hasPendingManagedFixture(tournament.value)
)

/** Taking a job is only on offer before the season has played a match. */
const canBecomeManager = computed(
  () => !tournament.value?.manager && !isFinished.value && !hasAnyResults.value
)

const managedTeamName = computed(() => {
  const teamId = tournament.value?.manager?.teamId
  if (!teamId) return undefined
  return allTeams.value.find((tm) => tm.id === teamId)?.name
})

const showManagerPicker = ref(false)
const showPrediction = ref(false)
const sharingImage = ref(false)
const showShareSheet = ref(false)
const shareKind = ref<ShareImageKind>("poster")
/** The kind the share sheet opens on: the awards image when asked from the awards sheet. */
const shareInitialKind = ref<ShareImageKind | undefined>()
const showAwards = ref(false)
const AWARDS_DELAY_MS = 1_500
function onShareAwards() {
  showAwards.value = false
  shareInitialKind.value = "awards"
  showShareSheet.value = true
}

/**
 * One auto-popup at a time: the review ask, support prompt or ad that closes a
 * season waits until the awards sheet (and the awards share it can lead to) is
 * closed or skipped, so it never lands on top of it.
 */
let endPending = false
function runTournamentEnd() {
  if (!endPending) return
  endPending = false
  onTournamentFinished()
}
watch(
  () => showAwards.value || showShareSheet.value,
  (open) => {
    if (!open) runTournamentEnd()
  }
)
onBeforeUnmount(runTournamentEnd)

const shareFormat = ref<ShareImageFormat>("standard")
function onShareImage(kind: ShareImageKind, format: ShareImageFormat) {
  shareKind.value = kind
  shareFormat.value = format
  showShareSheet.value = false
  sharingImage.value = true
}

/**
 * The transfer window sheet. A new season that ran one arrives with
 * `?transfers=1` (see useTournamentDetail), which opens it once and is then
 * dropped, so going back or reloading does not open it again.
 */
const showTransfers = ref(false)
const showCalendar = ref(false)
watch(
  () => route.query.transfers,
  (flag) => {
    if (flag !== "1") return
    showTransfers.value = true
    void router.replace({ query: {} })
  },
  { immediate: true }
)
function onManagerConfirmed() {
  showManagerPicker.value = false
  changeTab("manager")
}

// The tab surface is sized to the rest of the screen, so each panel scrolls
// inside itself instead of growing the page.
const tabSurface = ref<HTMLElement | null>(null)
const { height: tabSurfaceHeight } = useFillViewportHeight(tabSurface)

const {
  isMultiTier,
  activeTierIdx,
  activeTab,
  isCustom,
  orderedPhases,
  groupSubTab,
  isGroupFormat,
  hasWildcards,
  isLeagueFormat,
  isSwissFormat,
  hasLeaguePlayoff,
  bracketAllowed,
  bracketReady,
  changeTab,
  visibleTabs,
} = useTournamentTabs(tournament)

const playoffDrawModal = ref<InstanceType<typeof AppModal> | null>(null)
const leaguePlayoffDrawModal = ref<InstanceType<typeof AppModal> | null>(null)
const seasonModal = ref<InstanceType<typeof AppModal> | null>(null)

/** Heavy on a big tournament (stats walks every report), so never mounted just for being next door. */
const DEFERRED_TABS: MainTab[] = ["stats"]

const {
  showSeasonModal,
  showManualSeason,
  showMultiTierModal,
  showRelegationModal,
  handleRelegationSeasonConfirm,
  showPlayoffManualDraw,
  showLeaguePlayoffManualDraw,
  showCeremony,
  ceremonyContext,
  ceremonyPots,
  ceremonyFixedPlan,
  ceremonyAction,
  canStartLeaguePlayoffFlow,
  leaguePlayoffData,
  manualSeasonTeams,
  groupPlayoffQualifiers,
  leaguePlayoffQualifiers,
  openNewSeason,
  onCeremonyUseOldDraw,
  onCeremonyComplete,
  handleMultiTierSeasonConfirm,
  onStartLeaguePlayoff,
  handleLeaguePlayoffManualConfirm,
  handleManualSeasonConfirm,
  closeSeasonModal,
  handleQuickGroupDraw,
  onAdvance,
  onAdvancePhase,
  entrantsPhaseId,
  onEntrantsConfirm,
  handlePlayoffManualConfirm,
} = useTournamentCeremonies(tournament, allTeams, startNewSeason, startNewLeagueSeason, isMultiTier)

/** The phase whose direct entrants are being picked, while that picker is open. */
const entrantsPhase = computed(() =>
  tournament.value?.phases?.find((p) => p.id === entrantsPhaseId.value)
)

const allGroupsDone = computed(
  () => tournament.value?.groups?.every((g) => g.matches.every((m) => m.result !== null)) ?? false
)

/** The open division's promotion play-off places, and the play-off once drawn. */
const activeTierPlayoffRange = computed(() =>
  tournament.value ? promotionPlayoffRange(tournament.value, activeTierIdx.value) : null
)
const activeTierPlayoff = computed(() =>
  tournament.value ? promotionPlayoffOf(tournament.value, activeTierIdx.value) : undefined
)

/** Phases whose sources are all finished and which have not been drawn yet. */
const readyPhases = computed(() => (tournament.value ? advancablePhases(tournament.value) : []))

function advanceNextPhase() {
  const next = readyPhases.value[0]
  if (next) onAdvancePhase(next.id)
}

const showAdvanceButton = computed(() => {
  if (isCustom.value) return readyPhases.value.length > 0
  return isGroupFormat.value && !tournament.value?.groupsDone && allGroupsDone.value
})

/** Phases with a fixture to show — a pending one has nothing yet. */
const startedPhases = computed(() => orderedPhases.value.filter((p) => p.status !== "pending"))

const fixturePhaseId = ref("")
watch(
  startedPhases,
  (phases) => {
    // Follow the graph forward as phases open up, unless the user has picked
    // one themselves and it is still there.
    if (phases.some((p) => p.id === fixturePhaseId.value)) return
    // A multi-tier league's play-offs sit beside its own fixtures, which stay
    // the default; "" is that league view.
    if (!isCustom.value) {
      fixturePhaseId.value = ""
      return
    }
    const live = phases.find((p) => p.status !== "done") ?? phases[phases.length - 1]
    fixturePhaseId.value = live?.id ?? ""
  },
  { immediate: true }
)

/** Only the phase whose fixtures are on screen — built here rather than for
 *  every phase at once, so a result in one does not rebuild the others. */
const fixturePhaseView = computed(() => {
  const t = tournament.value
  const phase = t?.phases?.find((x) => x.id === fixturePhaseId.value)
  return t && phase ? phaseTournamentView(t, phase) : undefined
})

const advanceLabel = computed(() => {
  const next = readyPhases.value[0]
  return next ? trns("tournament.phases.advance", { phase: next.name }) : undefined
})

const showStartPlayoffButton = computed(
  () =>
    isLeagueFormat.value &&
    !!leaguePlayoffData.value?.enabled &&
    !hasLeaguePlayoff.value &&
    canStartLeaguePlayoffFlow.value
)
</script>

<template>
  <div class="page">
    <div v-if="!tournament">
      <p class="not-found">
        {{ trns("tournament.notFound") }}
        <RouterLink to="/tournaments">
          {{ trns("common.back") }}
        </RouterLink>
      </p>
    </div>
    <template v-else>
      <DetailHeader
        :name="tournament.name"
        :season="tournament.season"
        :is-finished="isFinished"
        :show-advance="showAdvanceButton"
        :advance-label="advanceLabel"
        :show-start-playoff="showStartPlayoffButton"
        :seasons="seasons"
        :current-season-id="tournament.id"
        :manager-blocked="managerBlocked"
        :can-become-manager="canBecomeManager"
        :can-predict="!isCustom"
        :can-undo="store.canUndo(tournament.id)"
        :unsaved="unsaved"
        :saving="saving"
        :sharing-image="sharingImage"
        :has-transfers="!!tournament.transfers?.length"
        @save="onSave"
        @share-image="
          () => {
            shareInitialKind = undefined
            showShareSheet = true
          }
        "
        @open-awards="showAwards = true"
        @open-calendar="showCalendar = true"
        @show-transfers="showTransfers = true"
        @back="router.push('/tournaments')"
        @open-new-season="openNewSeason"
        @open-manager-picker="showManagerPicker = true"
        @predict="showPrediction = true"
        @simulate-all="store.simulateTournament(tournament!.id)"
        @undo="store.undoLastSimulation(tournament!.id)"
        @open-settings="router.push(`/tournaments/${tournament!.id}/settings`)"
        @advance="isCustom ? advanceNextPhase() : onAdvance()"
        @start-playoff="onStartLeaguePlayoff"
        @switch-season="switchSeason"
      />

      <DetailPhaseTabs
        :active-tab="activeTab"
        :is-league-format="isLeagueFormat"
        :is-group-format="isGroupFormat"
        :is-swiss-format="isSwissFormat"
        :bracket-allowed="bracketAllowed"
        :manager-team-name="managedTeamName"
        :phases="isCustom ? orderedPhases.map((p) => ({ id: p.id, name: p.name })) : undefined"
        :show-predictions="visibleTabs.includes('predictions')"
        @change-tab="changeTab"
      />

      <div ref="tabSurface" class="tab-surface" :style="{ height: tabSurfaceHeight }">
        <AppSwipeView v-model="activeTab" :tabs="visibleTabs" :deferred="DEFERRED_TABS">
          <template #default="{ tab }">
            <div v-if="tab === 'manager'" class="tab-panel">
              <ManagerTeamPanel :tournament-id="tournament.id" />
            </div>
            <!-- Custom format: one slide per phase. The panel resolves the
                   phase itself, so this page asks for it once instead of a
                   dozen times, and each phase re-renders on its own. -->
            <div v-else-if="phaseIdOf(tab)" class="tab-panel">
              <PhasePanel :tournament="tournament" :phase-id="phaseIdOf(tab)!" :teams="allTeams" />
            </div>
            <div v-else-if="tab === 'league'" class="tab-panel">
              <template v-if="isMultiTier && tournament.tiers">
                <div class="gs-subtab-row">
                  <AppSubTabBar
                    :options="
                      tournament.tiers.map((tier, ti) => ({
                        value: String(ti),
                        label: tier.name,
                      }))
                    "
                    :model-value="String(activeTierIdx)"
                    @update:model-value="(v) => changeTab('league', Number(v))"
                  />
                </div>
                <Transition name="tab" mode="out-in">
                  <div :key="activeTierIdx" class="tier-view">
                    <LeagueView
                      :tournament="tournament"
                      :teams="allTeams"
                      :league-override="tournament.tiers[activeTierIdx]?.league"
                      :relegation-count-override="relegationCountFor(tournament, activeTierIdx)"
                      :promotion-count="directPromotionCountFor(tournament, activeTierIdx)"
                      :promotion-playoff-range="activeTierPlayoffRange ?? undefined"
                      :playoff-qualifier-count="
                        activeTierIdx === 0 && leaguePlayoffData?.enabled
                          ? leaguePlayoffData.qualifierCount
                          : 0
                      "
                    />
                    <!-- The division's promotion play-off: drawn automatically
                         once its table is final, played like any knockout. -->
                    <AppCard
                      v-if="activeTierPlayoffRange"
                      variant="outlined"
                      :title="trns('promotion.playoffTitle')"
                    >
                      <!-- The bracket fills its parent's height, so it needs one. -->
                      <div v-if="activeTierPlayoff" class="tier-playoff-bracket">
                        <PhasePanel
                          :tournament="tournament"
                          :phase-id="activeTierPlayoff.id"
                          :teams="allTeams"
                        />
                      </div>
                      <p v-else class="tier-playoff-pending">
                        {{
                          trns("promotion.playoffPending", {
                            from: activeTierPlayoffRange.fromRank,
                            to: activeTierPlayoffRange.toRank,
                          })
                        }}
                      </p>
                    </AppCard>
                  </div>
                </Transition>
              </template>
              <template v-else>
                <LeagueView
                  :tournament="tournament"
                  :teams="allTeams"
                  :playoff-qualifier-count="
                    leaguePlayoffData?.enabled ? leaguePlayoffData.qualifierCount : 0
                  "
                />
              </template>
            </div>
            <div v-else-if="tab === 'groups'" class="tab-panel">
              <div v-if="hasWildcards" class="gs-subtab-row">
                <AppSubTabBar
                  v-model="groupSubTab"
                  :options="[
                    { value: 'groups', label: trns('tournament.tabs.groups') },
                    { value: 'wildcards', label: trns('tournament.tabs.wildcards') },
                  ]"
                />
              </div>
              <div class="gs-body">
                <GroupStage
                  v-if="!hasWildcards || groupSubTab === 'groups'"
                  :tournament="tournament"
                  :teams="allTeams"
                />
                <WildcardRankings v-else :tournament="tournament" :teams="allTeams" />
              </div>
            </div>
            <div v-else-if="tab === 'fixtures'" class="tab-panel">
              <!-- Custom: one phase's fixtures at a time, picked the same way
                     a multi-tier league picks a division. -->
              <template v-if="isCustom">
                <div v-if="startedPhases.length > 1" class="gs-subtab-row">
                  <AppSubTabBar
                    v-model="fixturePhaseId"
                    :options="startedPhases.map((p) => ({ value: p.id, label: p.name }))"
                  />
                </div>
                <FixturesPanel
                  v-if="fixturePhaseView"
                  :key="fixturePhaseId"
                  :tournament="fixturePhaseView"
                  :teams="allTeams"
                  :phase-id="fixturePhaseId"
                />
                <div v-else class="locked-panel">
                  {{ trns("tournament.phases.notStarted") }}
                </div>
              </template>
              <!-- Multi-tier: the divisions' fixtures, plus each promotion
                   play-off once drawn. -->
              <template v-else-if="startedPhases.length">
                <div class="gs-subtab-row">
                  <AppSubTabBar
                    v-model="fixturePhaseId"
                    :options="[
                      { value: '', label: trns('tournament.tabs.league') },
                      ...startedPhases.map((p) => ({ value: p.id, label: p.name })),
                    ]"
                  />
                </div>
                <FixturesPanel
                  v-if="fixturePhaseView"
                  :key="fixturePhaseId"
                  :tournament="fixturePhaseView"
                  :teams="allTeams"
                  :phase-id="fixturePhaseId"
                />
                <FixturesPanel v-else :tournament="tournament" :teams="allTeams" />
              </template>
              <FixturesPanel v-else :tournament="tournament" :teams="allTeams" />
            </div>
            <div v-else-if="tab === 'bracket'" class="tab-panel">
              <BracketPanel
                v-if="bracketReady"
                :tournament="tournament"
                :teams="allTeams"
                :title="trns('tournament.tabs.bracket')"
              />
              <div v-else class="locked-panel">
                {{
                  trns(
                    isGroupFormat
                      ? "tournament.locked.bracketNeedsGroups"
                      : "tournament.locked.bracketNeedsPlayoff"
                  )
                }}
              </div>
            </div>
            <div v-else-if="tab === 'stats'" class="tab-panel">
              <TournamentStats v-if="hasAnyResults" :tournament="tournament" :teams="allTeams" />
              <div v-else class="locked-panel">{{ trns("tournament.locked.stats") }}</div>
            </div>
            <div v-else-if="tab === 'predictions'" class="tab-panel">
              <PredictionsPanel :tournament="tournament" :teams="allTeams" />
            </div>
            <!-- The table draws its own cell padding. -->
            <div v-else class="tab-panel tab-panel--flush">
              <ParticipantsTable :teams="allTeams" :tournament="tournament" />
            </div>
          </template>
        </AppSwipeView>
      </div>
    </template>

    <AwardsSheet
      v-if="showAwards && tournament"
      :tournament="tournament"
      :teams="allTeams"
      shareable
      @share="onShareAwards"
      @close="showAwards = false"
    />

    <FixtureCalendarSheet
      v-if="showCalendar && tournament"
      :tournament="tournament"
      :teams="allTeams"
      @close="showCalendar = false"
    />

    <TransfersSheet
      v-if="showTransfers && tournament?.transfers?.length"
      :deals="tournament.transfers"
      :teams="allTeams"
      @close="showTransfers = false"
    />

    <ShareImageSheet
      v-if="showShareSheet && tournament"
      :kinds="['poster', 'champion', 'awards']"
      :disabled-kinds="tournament.winnerId ? [] : ['champion', 'awards']"
      :initial-kind="shareInitialKind"
      @close="showShareSheet = false"
      @create="onShareImage"
    />
    <TournamentPosterExport
      v-if="sharingImage && tournament"
      :tournament="tournament"
      :teams="allTeams"
      :kind="shareKind"
      :format="shareFormat"
      @done="sharingImage = false"
    />

    <MonteCarloSheet
      v-if="showPrediction && tournament"
      :tournament="tournament"
      @close="showPrediction = false"
    />

    <ManagerTeamPickerModal
      v-if="showManagerPicker && tournament"
      :tournament-id="tournament.id"
      @confirmed="onManagerConfirmed"
      @close="showManagerPicker = false"
    />

    <DrawCeremony
      v-if="showCeremony && ceremonyContext"
      :title="trns('drawCeremony.title')"
      :context="ceremonyContext"
      :teams="allTeams"
      :initial-pots="ceremonyPots"
      :fixed-plan="ceremonyFixedPlan"
      :previous-team-ids="ceremonyAction === 'season' ? tournament?.teamIds : undefined"
      :all-available-teams="ceremonyAction === 'season' ? allTeams : undefined"
      @complete="onCeremonyComplete"
      @use-old-draw="onCeremonyUseOldDraw"
      @cancel="showCeremony = false"
    >
      <template v-if="ceremonyAction === 'season' && tournament?.links?.length" #lead>
        <LinkedEntrantsNote :tournament="tournament" :teams="allTeams" />
      </template>
    </DrawCeremony>

    <PhaseEntrantsModal
      v-if="entrantsPhase && tournament"
      :tournament="tournament"
      :phase="entrantsPhase"
      :all-teams="allTeams"
      @confirm="onEntrantsConfirm"
      @close="entrantsPhaseId = null"
    />

    <NewSeasonRelegationModal
      v-if="showRelegationModal && tournament"
      :tournament="tournament"
      :all-teams="allTeams"
      @confirm="handleRelegationSeasonConfirm"
      @close="showRelegationModal = false"
    />

    <DetailMultiTierModal
      v-if="showMultiTierModal && tournament?.tiers"
      :tournament="tournament"
      :all-teams="allTeams"
      @confirm="handleMultiTierSeasonConfirm"
      @close="showMultiTierModal = false"
    />

    <AppModal
      v-if="showPlayoffManualDraw && tournament"
      ref="playoffDrawModal"
      :title="trns('leaguePlayoff.playoffDrawTitle')"
      :width="'min(680px, calc(100vw - 32px))'"
      @close="showPlayoffManualDraw = false"
    >
      <PlayoffManualDraw
        :qualifiers="groupPlayoffQualifiers"
        :teams="allTeams"
        @confirm="(ids: string[]) => playoffDrawModal?.close(() => handlePlayoffManualConfirm(ids))"
        @cancel="playoffDrawModal?.close()"
      />
    </AppModal>

    <AppModal
      v-if="showLeaguePlayoffManualDraw && tournament"
      ref="leaguePlayoffDrawModal"
      :title="trns('leaguePlayoff.playoffDrawTitle')"
      :width="'min(680px, calc(100vw - 32px))'"
      @close="showLeaguePlayoffManualDraw = false"
    >
      <PlayoffManualDraw
        :qualifiers="leaguePlayoffQualifiers"
        :teams="allTeams"
        @confirm="
          (ids: string[]) =>
            leaguePlayoffDrawModal?.close(() => handleLeaguePlayoffManualConfirm(ids))
        "
        @cancel="leaguePlayoffDrawModal?.close()"
      />
    </AppModal>

    <AppModal
      v-if="showSeasonModal"
      ref="seasonModal"
      :title="`${trns('tournament.newSeason')} — ${tournament?.name}`"
      :width="showManualSeason && isGroupFormat ? 'min(680px, calc(100vw - 32px))' : undefined"
      @close="closeSeasonModal"
    >
      <LinkedEntrantsNote
        v-if="showManualSeason && tournament?.links?.length"
        class="season-links"
        :tournament="tournament"
        :teams="allTeams"
      />
      <template v-if="showManualSeason && isGroupFormat">
        <GroupDraw
          :teams="manualSeasonTeams"
          :group-count="tournament?.groups?.length ?? 2"
          @confirm="(ids: string[]) => seasonModal?.close(() => handleManualSeasonConfirm(ids))"
          @cancel="seasonModal?.close()"
          @quick-draw="handleQuickGroupDraw"
        />
      </template>
      <template v-else-if="showManualSeason">
        <ManualDraw
          :teams="manualSeasonTeams"
          @confirm="(ids: string[]) => seasonModal?.close(() => handleManualSeasonConfirm(ids))"
          @cancel="seasonModal?.close()"
        />
      </template>
    </AppModal>
  </div>
</template>

<style scoped>
.season-links {
  margin-bottom: var(--sp-3);
}

.tab-surface {
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  background: var(--surface);
  overflow: hidden;
}

.tab-panel {
  min-width: 0;
  height: 100%;
  padding: var(--sp-3);
  /* Both axes are named on purpose: a lone overflow-y turns overflow-x into
     auto, and a horizontal scroller here would eat the swipe. */
  overflow-x: hidden;
  overflow-y: auto;
}

.tab-panel--flush {
  padding: 0;
}

.gs-subtab-row {
  margin-bottom: var(--sp-3);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.not-found {
  color: var(--text-muted);
}

.tier-view {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}

.tier-playoff-bracket {
  height: min(60vh, 460px);
}

.tier-playoff-pending {
  margin: 0;
  padding: var(--sp-2) var(--sp-4) var(--sp-4);
  text-align: center;
  color: var(--text-muted);
  font-size: var(--fs-sm);
}

.locked-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  min-height: 160px;
  padding: var(--sp-4);
  text-align: center;
  color: var(--text-muted);
  font-size: var(--fs-sm);
}

@media (max-width: 600px) {
  .tab-surface {
    margin-inline: calc(var(--sp-2) * -1);
    border-inline: none;
    border-radius: 0;
  }

  .tab-panel {
    padding: var(--sp-2);
  }
}
</style>
