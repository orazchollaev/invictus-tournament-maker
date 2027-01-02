<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from "vue"
import { useRouter } from "vue-router"
import { useI18n } from "vue-i18n"
import { ChartColumn } from "@lucide/vue"

// Single files, not the folder barrels: a barrel pulls in everything it
// lists (the phases one brings the whole @vue-flow graph editor), and this page
// is opened for every tournament. What only opens on a tap loads on that tap.
import BracketPanel from "@/features/bracket/components/BracketPanel.vue"
import DetailFixturesTab from "@/pages/tournament/components/DetailFixturesTab.vue"
import DetailGroupsTab from "@/pages/tournament/components/DetailGroupsTab.vue"
import DetailHeader from "@/pages/tournament/components/DetailHeader.vue"
import DetailLeagueTab from "@/pages/tournament/components/DetailLeagueTab.vue"
import DetailPhaseTabs from "@/pages/tournament/components/DetailPhaseTabs.vue"
import DetailSheets from "@/pages/tournament/components/DetailSheets.vue"
import { phaseIdOf, type MainTab } from "@/pages/tournament/utils/types"
import ManagerTeamPanel from "@/features/manager/components/ManagerTeamPanel.vue"
import LinkedEntrantsNote from "@/pages/tournament/components/new-season/LinkedEntrantsNote.vue"
import ParticipantsTable from "@/pages/tournament/components/participants/ParticipantsTable.vue"
import PhasePanel from "@/pages/tournament/components/PhasePanel.vue"
import TournamentStats from "@/features/stats/components/TournamentStats.vue"
import { AppLockedPanel, AppSwipeView } from "@/shared/ui"
import { advancablePhases, matchProgress } from "@/domain"
import { useRawTournament } from "@/data/tournament/useRawTournament"
import { hasPendingManagedFixture } from "@/domain/manager/managerFixtures"
import { useCeremony } from "@/features/draw/composables/useCeremony"
import { useDetailSheets } from "@/pages/tournament/composables/useDetailSheets"
import { useNewSeason } from "@/pages/tournament/composables/useNewSeason"
import { usePhaseStart } from "@/pages/tournament/composables/usePhaseStart"
import { usePlayoffDraw } from "@/pages/tournament/composables/usePlayoffDraw"
import { useRedrawReveal } from "@/pages/tournament/composables/useRedrawReveal"
import { tournamentColorVars } from "@/shared/constants/tournamentColors"
import { useTournamentColors } from "@/pages/tournament/composables/useTournamentColors"
import { useTournamentDetail } from "@/pages/tournament/composables/useTournamentDetail"
import { useTournamentTabs } from "@/pages/tournament/composables/useTournamentTabs"
import { useCollapseOnScroll } from "@/shared/composables/useCollapseOnScroll"
import { useFillViewportHeight } from "@/shared/composables/useFillViewportHeight"
import { provideManagedTeam } from "@/features/teams/composables/useManagedTeam"
import { showAlert } from "@/shared/composables/useDialog"

const DrawCeremony = defineAsyncComponent(
  () => import("@/features/draw/components/DrawCeremony.vue")
)
const PlayoffDrawModal = defineAsyncComponent(
  () => import("@/features/draw/components/PlayoffDrawModal.vue")
)
const ManualSeasonModal = defineAsyncComponent(
  () => import("@/pages/tournament/components/new-season/ManualSeasonModal.vue")
)
const NewSeasonRelegationModal = defineAsyncComponent(
  () => import("@/pages/tournament/components/new-season/NewSeasonRelegationModal.vue")
)
const DetailMultiTierModal = defineAsyncComponent(
  () => import("@/pages/tournament/components/DetailMultiTierModal.vue")
)
const PhaseEntrantsModal = defineAsyncComponent(
  () => import("@/features/phases/components/PhaseEntrantsModal.vue")
)
const PredictionsPanel = defineAsyncComponent(
  () => import("@/pages/tournament/components/PredictionsPanel.vue")
)

const { t: trns } = useI18n()
const router = useRouter()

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

useTournamentColors(() => tournament.value)

const rawOf = useRawTournament()
const progress = computed(() => {
  const t = rawOf(tournament.value)
  return t ? matchProgress(t) : { played: 0, total: 0 }
})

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

const { sheet } = useDetailSheets(tournament, isFinished)
const sharingImage = ref(false)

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

// The tab surface is sized to the rest of the screen, so each panel scrolls
// inside itself instead of growing the page.
const tabSurface = ref<HTMLElement | null>(null)
const { height: tabSurfaceHeight } = useFillViewportHeight(tabSurface)

const {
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

const collapsed = useCollapseOnScroll(tabSurface, () => activeTab.value)

/** Heavy on a big tournament (stats walks every report), so never mounted just for being next door. */
const DEFERRED_TABS: MainTab[] = ["stats"]

// ── Draws: every one of them is shown by the same ceremony ──────────
const { ceremony, openCeremony, cancelCeremony, completeCeremony, useOldDraw } = useCeremony()
useRedrawReveal(tournament, allTeams, ceremony, openCeremony)

const {
  seasonTeams,
  showManualSeason,
  showMultiTierModal,
  showRelegationModal,
  openNewSeason,
  onRelegationConfirm,
  onMultiTierConfirm,
  onManualSeasonConfirm,
  onQuickGroupDraw,
} = useNewSeason(tournament, allTeams, startNewSeason, startNewLeagueSeason, openCeremony)

const {
  leaguePlayoffData,
  canStartLeaguePlayoff,
  manualDraw,
  manualDrawQualifiers,
  onManualDrawConfirm,
  onAdvance,
  onStartLeaguePlayoff,
} = usePlayoffDraw(tournament, allTeams, openCeremony)

const { entrantsPhase, entrantsPhaseId, onAdvancePhase, onEntrantsConfirm } = usePhaseStart(
  tournament,
  allTeams,
  openCeremony
)

// ── The header's next step ──────────────────────────────────────────
/** The first phase whose sources are all finished and which has not been drawn yet. */
const nextPhase = computed(() =>
  tournament.value ? advancablePhases(tournament.value)[0] : undefined
)

const allGroupsDone = computed(
  () => tournament.value?.groups?.every((g) => g.matches.every((m) => m.result !== null)) ?? false
)

const showAdvanceButton = computed(() => {
  if (isCustom.value) return !!nextPhase.value
  return isGroupFormat.value && !tournament.value?.groupsDone && allGroupsDone.value
})

const advanceLabel = computed(() =>
  nextPhase.value ? trns("tournament.phases.advance", { phase: nextPhase.value.name }) : undefined
)

function advance() {
  if (!isCustom.value) onAdvance()
  else if (nextPhase.value) onAdvancePhase(nextPhase.value.id)
}

const showStartPlayoffButton = computed(
  () =>
    isLeagueFormat.value &&
    !!leaguePlayoffData.value?.enabled &&
    !hasLeaguePlayoff.value &&
    canStartLeaguePlayoff.value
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
        :colors="tournamentColorVars(tournament)"
        :collapsed="collapsed"
        :season="tournament.season"
        :progress="progress"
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
        @share-image="sheet = 'share'"
        @open-awards="sheet = 'awards'"
        @open-calendar="sheet = 'calendar'"
        @show-transfers="sheet = 'transfers'"
        @back="router.push('/tournaments/series/' + encodeURIComponent(tournament.name))"
        @open-new-season="openNewSeason"
        @open-manager-picker="sheet = 'managerPicker'"
        @predict="sheet = 'prediction'"
        @simulate-all="store.simulateTournament(tournament!.id)"
        @undo="store.undoLastSimulation(tournament!.id)"
        @open-settings="router.push(`/tournaments/${tournament!.id}/settings`)"
        @advance="advance"
        @start-playoff="onStartLeaguePlayoff"
        @switch-season="switchSeason"
      >
        <template #tabs>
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
        </template>
      </DetailHeader>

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
              <DetailLeagueTab
                v-model:tier-idx="activeTierIdx"
                :tournament="tournament"
                :teams="allTeams"
              />
            </div>
            <div v-else-if="tab === 'groups'" class="tab-panel">
              <DetailGroupsTab
                v-model:view="groupSubTab"
                :tournament="tournament"
                :teams="allTeams"
                :has-wildcards="hasWildcards"
              />
            </div>
            <div v-else-if="tab === 'fixtures'" class="tab-panel">
              <DetailFixturesTab
                :tournament="tournament"
                :teams="allTeams"
                :is-custom="isCustom"
                :phases="orderedPhases"
              />
            </div>
            <div v-else-if="tab === 'bracket'" class="tab-panel" :class="{ flush: bracketReady }">
              <BracketPanel
                v-if="bracketReady"
                :tournament="tournament"
                :teams="allTeams"
                :title="trns('tournament.tabs.bracket')"
              />
              <AppLockedPanel
                v-else
                :text="
                  trns(
                    isGroupFormat
                      ? 'tournament.locked.bracketNeedsGroups'
                      : 'tournament.locked.bracketNeedsPlayoff'
                  )
                "
                :action="trns('tournament.tabs.fixtures')"
                @action="changeTab('fixtures')"
              />
            </div>
            <div v-else-if="tab === 'stats'" class="tab-panel">
              <TournamentStats v-if="hasAnyResults" :tournament="tournament" :teams="allTeams" />
              <AppLockedPanel
                v-else
                :text="trns('tournament.locked.stats')"
                :icon="ChartColumn"
                :action="trns('tournament.tabs.fixtures')"
                @action="changeTab('fixtures')"
              />
            </div>
            <div v-else-if="tab === 'predictions'" class="tab-panel">
              <PredictionsPanel :tournament="tournament" :teams="allTeams" />
            </div>
            <div v-else class="tab-panel">
              <ParticipantsTable :teams="allTeams" :tournament="tournament" />
            </div>
          </template>
        </AppSwipeView>
      </div>

      <DetailSheets
        v-model:sheet="sheet"
        v-model:sharing-image="sharingImage"
        :tournament="tournament"
        :teams="allTeams"
        @manager-picked="changeTab('manager')"
      />

      <DrawCeremony
        v-if="ceremony"
        :title="trns('drawCeremony.title')"
        :context="ceremony.context"
        :teams="allTeams"
        :initial-pots="ceremony.pots"
        :fixed-plan="ceremony.plan"
        :previous-team-ids="ceremony.action === 'season' ? tournament.teamIds : undefined"
        :all-available-teams="ceremony.action === 'season' ? allTeams : undefined"
        @complete="completeCeremony"
        @use-old-draw="useOldDraw"
        @cancel="cancelCeremony"
      >
        <template v-if="ceremony.action === 'season' && tournament.links?.length" #lead>
          <LinkedEntrantsNote :tournament="tournament" :teams="allTeams" />
        </template>
      </DrawCeremony>

      <PhaseEntrantsModal
        v-if="entrantsPhase"
        :tournament="tournament"
        :phase="entrantsPhase"
        :all-teams="allTeams"
        @confirm="onEntrantsConfirm"
        @close="entrantsPhaseId = null"
      />

      <PlayoffDrawModal
        v-if="manualDraw"
        :qualifiers="manualDrawQualifiers"
        :teams="allTeams"
        @confirm="onManualDrawConfirm"
        @close="manualDraw = null"
      />

      <NewSeasonRelegationModal
        v-if="showRelegationModal"
        :tournament="tournament"
        :all-teams="allTeams"
        @confirm="onRelegationConfirm"
        @close="showRelegationModal = false"
      />

      <DetailMultiTierModal
        v-if="showMultiTierModal && tournament.tiers"
        :tournament="tournament"
        :all-teams="allTeams"
        @confirm="onMultiTierConfirm"
        @close="showMultiTierModal = false"
      />

      <ManualSeasonModal
        v-if="showManualSeason"
        :tournament="tournament"
        :all-teams="allTeams"
        :teams="seasonTeams"
        @confirm="onManualSeasonConfirm"
        @quick-draw="onQuickGroupDraw"
        @close="showManualSeason = false"
      />
    </template>
  </div>
</template>

<style scoped>
/* Out to the page's edge: the panels' own padding puts the cards back in line,
   and the bracket runs all the way across a phone. */
.tab-surface {
  margin-inline: calc(var(--sp-2) * -1);
  overflow: hidden;
}

.tab-panel {
  min-width: 0;
  height: 100%;
  padding: var(--sp-3) var(--sp-2);
  /* Both axes are named on purpose: a lone overflow-y turns overflow-x into
     auto, and a horizontal scroller here would eat the swipe. */
  overflow-x: hidden;
  overflow-y: auto;
}

.not-found {
  color: var(--text-muted);
}

@media (max-width: 600px) {
  .tab-panel.flush {
    padding: 0;
  }
  .flush :deep(.bracket-panel) {
    border-inline: 0;
    border-radius: 0;
  }
}
</style>
