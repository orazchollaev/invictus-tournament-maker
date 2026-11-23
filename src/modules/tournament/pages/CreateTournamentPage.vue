<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from "vue"
import { useSettingsStore } from "@/modules/settings/store"
import { ManualDraw } from "../components/draw"
import { GroupDraw } from "../components/group"
import { TeamSelectorButton, TeamSelectorFullscreenModal } from "../components/shared"
import { DrawCeremony } from "../components/draw-ceremony"
import {
  House,
  Info,
  LayoutGrid,
  LayoutTemplate,
  List,
  Scale,
  Shuffle,
  Trophy,
  Users,
  Workflow,
} from "@lucide/vue"
import { randomTournamentName } from "@/composables/useRandomNames"
import type { CeremonyContext, DrawMode, DrawPlan, Pot } from "@/engine"
import {
  CreateFormatSelector,
  CreateKnockoutConfigModal,
  CreateLeagueConfigModal,
  CreateTemplateSheet,
} from "../components/create"
import {
  DrawRulesModal,
  GroupConfigModal,
  SwissConfigModal,
  VenueConfigModal,
} from "../components/config"
// Lazy: the blueprint editor pulls in Vue Flow, and most visits to this page
// never open it.
const PhaseGraphModal = defineAsyncComponent(
  () => import("../components/phases/PhaseGraphModal.vue")
)
import {
  entryPhases,
  phaseSeedMode,
  playoffPhaseDraw,
  randomSeed,
  type PortableFormat,
} from "@/engine"
import { useCreateTournamentDraft } from "../composables/useCreateTournamentDraft"
import { useCreateTournamentSubmit } from "../composables/useCreateTournamentSubmit"
import { SettingsTeamAdjustments } from "../components/settings"
import {
  AppButton,
  AppCard,
  AppChip,
  AppCollapsible,
  AppConfigButton,
  AppField,
  AppIcon,
  AppPageHeader,
  AppToggle,
} from "@/components/ui"
import { useI18n } from "vue-i18n"
import { useRouter } from "vue-router"
import { showConfirm } from "@/composables/useDialog"

const router = useRouter()
const settingsStore = useSettingsStore()

const draft = useCreateTournamentDraft()
const {
  name,
  selected,
  format,
  phaseGraph,
  phaseGraphErrors,
  phasesSummary,
  drawType,
  groupCount,
  qualifiersPerGroup,
  wildcardCount,
  groupLegMode,
  hasThirdPlace,
  doubleElim,
  playoffSeedMode,
  roundLegModes,
  thirdPlaceLegMode,
  awayGoals,
  redrawRounds,
  finalLegMode,
  leagueLegMode,
  tierCount,
  tierAssignments,
  promotionCount,
  promotionPlayoffSize,
  playoffEnabled,
  playoffQualifierCount,
  leaguePlayoffSeedMode,
  swissOpponentCount,
  swissPotCount,
  swissLegMode,
  swissBalanceHomeAway,
  swissDrawType,
  tiebreaker,
  winPoints,
  drawPoints,
  lossPoints,
  teamPointAdjustments,
  teamPowerAdjustments,
  allTeams,
  selectedTeams,
  swissErrors,
  canCreate,
  maxPlayoffQualifiers,
  bracketTeamCount,
  groupConfigSummary,
  knockoutConfigSummary,
  swissConfigSummary,
  leagueConfigSummary,
  applyGroupConfig,
  applyKnockoutConfig,
  applySwissConfig,
  applyLeagueConfig,
  applyVenueConfig,
  homeAdvantage,
  neutralFinal,
  autoTransfers,
  hasFinal,
  venueConfigSummary,
  pendingSwissSeed,
  drawRules,
  hasDrawRules,
  drawRulesGroups,
  drawRulesSummary,
} = draft
const { doCreate } = useCreateTournamentSubmit(draft)

const showTeamsFullscreen = ref(false)
const showManualDraw = ref(false)
const showCeremony = ref(false)
const ceremonyContext = ref<CeremonyContext | null>(null)
/** A pairing worked out ahead of the ceremony, which then only reveals it. */
const ceremonyDraw = ref<{ pots: Pot[]; plan: DrawPlan }>()
const { t } = useI18n()

// Phase configuration modals — opened from the AppConfigButton rows below the
// format cards. Each modal edits a local draft and only writes back to the
// draft above (via its "save" event) when the user actually hits Save;
// closing any other way (X, backdrop, Escape) discards it.
const showPhasesModal = ref(false)
const showGroupModal = ref(false)
const showKnockoutModal = ref(false)
const showLeagueModal = ref(false)
const showSwissModal = ref(false)
const showVenueModal = ref(false)
const showDrawRulesModal = ref(false)

/** The group count the draw rules are checked against: the group stage, or the entry group phase. */
const drawRulesGroupCount = computed(() => {
  if (format.value === "group+bracket") return groupCount.value
  const cfg = entryPhase.value?.config
  return cfg?.kind === "group" ? cfg.group.groupCount : undefined
})

// Format templates: a famous competition shape, loaded as a custom format.
const showTemplates = ref(false)
const templateTeams = ref<number | null>(null)
/** The phase graph holds the user's own edits, which a template would throw away. */
const graphEdited = ref(false)

async function applyTemplate(f: PortableFormat) {
  showTemplates.value = false
  if (graphEdited.value && phaseGraph.value.phases.length) {
    const replace = await showConfirm(t("templates.replaceConfirm"), {
      confirmLabel: t("templates.replace"),
      dangerous: true,
    })
    if (!replace) return
  }
  format.value = "custom"
  phaseGraph.value = { phases: f.phases, phaseEdges: f.phaseEdges }
  templateTeams.value = f.teamCount
  graphEdited.value = false
}

/** A graph saved from the editor is the user's own: the template it came from no longer describes it. */
function savePhaseGraph(graph: typeof phaseGraph.value) {
  phaseGraph.value = graph
  graphEdited.value = true
  templateTeams.value = null
}
const templateSummary = computed(() =>
  templateTeams.value && format.value === "custom"
    ? t("templates.loaded", { n: templateTeams.value })
    : t("templates.summary")
)

function handleCreate() {
  if (!canCreate.value) return
  if (format.value === "custom") {
    // A league entry phase has nothing to reveal — everyone plays everyone.
    const kind = entryPhase.value?.kind
    if (settingsStore.drawCeremony && kind && kind !== "league") openCeremony()
    else doCreate()
    return
  }
  if (format.value === "league") {
    doCreate()
    return
  }
  // Swiss has no manual draw, so it goes straight to the ceremony or creation.
  if (format.value === "swiss") {
    if (settingsStore.drawCeremony) openCeremony()
    else doCreate()
    return
  }
  if (drawType.value === "manual") {
    showManualDraw.value = true
    return
  }
  if (settingsStore.drawCeremony) {
    openCeremony()
    return
  }
  doCreate()
}

/** The phase the whole field enters — the only one with a draw at creation. */
const entryPhase = computed(
  () => entryPhases(phaseGraph.value.phases, phaseGraph.value.phaseEdges)[0]
)

function openCeremony() {
  // Custom: the ceremony draws the entry phase, since that is the only one
  // whose teams are known before a ball is kicked. Every later phase gets its
  // own draw when the user advances into it.
  if (format.value === "custom") {
    const phase = entryPhase.value
    if (!phase) return
    const cfg = phase.config
    // A play-off pairs without byes, which the ceremony's bracket draw cannot
    // do — so the phase works out its own pairing and the ceremony reveals it.
    ceremonyDraw.value =
      phase.kind === "playoff"
        ? playoffPhaseDraw(
            phase,
            selectedTeams.value.map((tm) => tm.id),
            selectedTeams.value,
            false
          )
        : undefined
    ceremonyContext.value = {
      kind: phase.kind === "group" ? "group" : phase.kind === "swiss" ? "swiss" : "bracket",
      teams: selectedTeams.value,
      drawMode: phaseSeedMode(phase) ?? "seeded",
      groupCount: cfg.kind === "group" ? cfg.group.groupCount : undefined,
      drawRules: drawRules.value ?? undefined,
      swiss:
        cfg.kind === "swiss"
          ? {
              opponentCount: cfg.swiss.opponentCount,
              potCount: cfg.swiss.potCount,
              balanceHomeAway: cfg.swiss.balanceHomeAway,
              seed: cfg.swiss.seed,
            }
          : undefined,
    }
    showCeremony.value = true
    return
  }
  ceremonyDraw.value = undefined
  if (format.value === "swiss") {
    pendingSwissSeed.value = randomSeed()
    ceremonyContext.value = {
      kind: "swiss",
      teams: selectedTeams.value,
      drawMode: swissDrawType.value as DrawMode,
      swiss: {
        opponentCount: swissOpponentCount.value,
        potCount: swissDrawType.value === "seeded" ? swissPotCount.value : 1,
        balanceHomeAway: swissBalanceHomeAway.value,
        seed: pendingSwissSeed.value,
      },
    }
    showCeremony.value = true
    return
  }
  ceremonyContext.value = {
    kind: format.value === "group+bracket" ? "group" : "bracket",
    teams: selectedTeams.value,
    drawMode: drawType.value as DrawMode,
    groupCount: format.value === "group+bracket" ? groupCount.value : undefined,
    drawRules: drawRules.value ?? undefined,
  }
  showCeremony.value = true
}

function onCeremonyComplete(orderedIds: string[]) {
  showCeremony.value = false
  doCreate(orderedIds)
}
</script>

<template>
  <div class="page">
    <AppPageHeader :title="$t('tournaments.newBtn')" @back="router.push('/tournaments')" />

    <!-- Manual draw overlay -->
    <AppCard v-if="showManualDraw" padding="md">
      <GroupDraw
        v-if="format === 'group+bracket'"
        :teams="selectedTeams"
        :group-count="groupCount"
        @confirm="(ids) => doCreate(ids)"
        @cancel="showManualDraw = false"
      />
      <ManualDraw
        v-else
        :teams="selectedTeams"
        @confirm="(ids) => doCreate(ids)"
        @cancel="showManualDraw = false"
      />
    </AppCard>

    <div v-else class="stack">
      <AppCard padding="md">
        <template #title>
          <AppIcon :icon="Info" size="md" />
          {{ t("tournament.create.name") }}
        </template>

        <AppField layout="stack">
          <div class="name-row">
            <input
              v-model="name"
              class="name-input"
              type="text"
              :placeholder="t('tournament.create.namePlaceholder')"
              :aria-label="t('tournament.create.name')"
              @keyup.enter="handleCreate"
            />
            <AppButton
              icon-only
              size="md"
              :title="t('tournament.create.randomName')"
              :aria-label="t('tournament.create.randomName')"
              @click="name = randomTournamentName()"
            >
              <AppIcon :icon="Shuffle" size="sm" />
            </AppButton>
          </div>
        </AppField>
      </AppCard>

      <AppCard padding="md">
        <template #title>
          <AppIcon :icon="Users" size="md" />
          {{ t("tournament.create.teams") }}
        </template>
        <TeamSelectorButton
          :teams="allTeams"
          :selected="selected"
          @click="showTeamsFullscreen = true"
        />
      </AppCard>

      <TeamSelectorFullscreenModal
        v-model:open="showTeamsFullscreen"
        :teams="allTeams"
        :selected="selected"
        @update:selected="selected = $event"
      />

      <CreateFormatSelector
        v-model:format="format"
        v-model:double-elim="doubleElim"
        v-model:playoff-enabled="playoffEnabled"
        v-model:group-count="groupCount"
        v-model:qualifiers-per-group="qualifiersPerGroup"
        :selected-count="selected.length"
      >
        <div class="config-button-stack">
          <AppConfigButton
            :icon="LayoutTemplate"
            :label="t('templates.button')"
            :summary="templateSummary"
            @click="showTemplates = true"
          />
          <AppConfigButton
            v-if="format === 'custom'"
            :icon="Workflow"
            :label="t('tournament.phases.button')"
            :summary="phasesSummary"
            @click="showPhasesModal = true"
          />
          <p
            v-for="err in phaseGraphErrors"
            :key="err.code + (err.phaseId ?? err.edgeId ?? '')"
            class="ctp-swiss-error"
          >
            {{ t(`tournament.phases.errors.${err.code}`, err.params ?? {}) }}
          </p>
          <AppConfigButton
            v-if="format === 'group+bracket'"
            :icon="LayoutGrid"
            :label="t('tournament.create.config.group')"
            :summary="groupConfigSummary"
            @click="showGroupModal = true"
          />
          <AppConfigButton
            v-if="format === 'league'"
            :icon="List"
            :label="t('tournament.create.config.league')"
            :summary="leagueConfigSummary"
            @click="showLeagueModal = true"
          />
          <AppConfigButton
            v-if="format === 'swiss'"
            :icon="Shuffle"
            :label="t('tournament.create.config.swiss')"
            :summary="swissConfigSummary"
            @click="showSwissModal = true"
          />
          <p v-for="key in swissErrors" :key="key" class="ctp-swiss-error">
            {{ t(`tournament.create.swissConfig.errors.${key}`, { teams: selected.length }) }}
          </p>
          <AppConfigButton
            v-if="
              (format !== 'league' && format !== 'swiss' && format !== 'custom') || playoffEnabled
            "
            :icon="Trophy"
            :label="t('tournament.create.config.knockout')"
            :summary="knockoutConfigSummary"
            @click="showKnockoutModal = true"
          />
          <AppConfigButton
            v-if="hasDrawRules"
            :icon="Scale"
            :label="t('drawRules.title')"
            :summary="drawRulesSummary"
            @click="showDrawRulesModal = true"
          />
          <AppConfigButton
            :icon="House"
            :label="t('tournament.venue.title')"
            :summary="venueConfigSummary"
            @click="showVenueModal = true"
          />
        </div>
      </CreateFormatSelector>

      <!-- Only does anything from the second season on, so it sits apart from the format setup. -->
      <AppCard padding="md">
        <div class="form-option">
          <span class="form-option-text">
            <span class="form-option-label">{{ t("tournament.transfers.auto") }}</span>
            <span class="form-option-hint">{{ t("tournament.transfers.autoHint") }}</span>
          </span>
          <AppToggle v-model="autoTransfers" :aria-label="t('tournament.transfers.auto')" />
        </div>
      </AppCard>

      <DrawRulesModal
        v-if="showDrawRulesModal"
        :rules="drawRules"
        :teams="selectedTeams"
        :group-count="drawRulesGroups ? drawRulesGroupCount : undefined"
        has-knockout
        :seeded="drawType === 'seeded'"
        @save="drawRules = $event"
        @close="showDrawRulesModal = false"
      />

      <VenueConfigModal
        v-if="showVenueModal"
        :home-advantage="homeAdvantage"
        :neutral-final="neutralFinal"
        :show-neutral-final="hasFinal"
        @save="applyVenueConfig"
        @close="showVenueModal = false"
      />

      <CreateTemplateSheet
        v-if="showTemplates"
        @apply="applyTemplate"
        @close="showTemplates = false"
      />
      <PhaseGraphModal
        v-if="showPhasesModal"
        :draft="phaseGraph"
        :team-count="selected.length"
        @save="savePhaseGraph"
        @close="showPhasesModal = false"
      />

      <GroupConfigModal
        v-if="showGroupModal"
        :draw-type="drawType"
        :group-count="groupCount"
        :qualifiers-per-group="qualifiersPerGroup"
        :wildcard-count="wildcardCount"
        :group-leg-mode="groupLegMode"
        :tiebreaker="tiebreaker"
        :win-points="winPoints"
        :draw-points="drawPoints"
        :loss-points="lossPoints"
        :team-count="selected.length"
        @save="applyGroupConfig"
        @close="showGroupModal = false"
      />

      <CreateKnockoutConfigModal
        v-if="showKnockoutModal"
        :variant="format === 'league' || format === 'swiss' ? 'leaguePlayoff' : 'bracket'"
        :is-group-format="format === 'group+bracket'"
        :draw-type="drawType"
        :double-elim="doubleElim"
        :has-third-place="hasThirdPlace"
        :round-leg-modes="roundLegModes"
        :final-leg-mode="finalLegMode"
        :third-place-leg-mode="thirdPlaceLegMode"
        :away-goals="awayGoals"
        :redraw-rounds="redrawRounds"
        :playoff-qualifier-count="playoffQualifierCount"
        :league-playoff-seed-mode="leaguePlayoffSeedMode"
        :group-playoff-seed-mode="playoffSeedMode"
        :max-playoff-qualifiers="maxPlayoffQualifiers"
        :bracket-team-count="bracketTeamCount"
        :selected-count="selected.length"
        @save="applyKnockoutConfig"
        @close="showKnockoutModal = false"
      />

      <SwissConfigModal
        v-if="showSwissModal"
        :opponent-count="swissOpponentCount"
        :pot-count="swissPotCount"
        :leg-mode="swissLegMode"
        :balance-home-away="swissBalanceHomeAway"
        :draw-type="swissDrawType"
        :tiebreaker="tiebreaker"
        :win-points="winPoints"
        :draw-points="drawPoints"
        :loss-points="lossPoints"
        :team-count="selected.length"
        @save="applySwissConfig"
        @close="showSwissModal = false"
      />

      <CreateLeagueConfigModal
        v-if="showLeagueModal"
        :league-leg-mode="leagueLegMode"
        :tier-count="tierCount"
        :tier-assignments="tierAssignments"
        :promotion-count="promotionCount"
        :promotion-playoff-size="promotionPlayoffSize"
        :tiebreaker="tiebreaker"
        :win-points="winPoints"
        :draw-points="drawPoints"
        :loss-points="lossPoints"
        :selected-teams="selectedTeams"
        :all-teams="allTeams"
        @save="applyLeagueConfig"
        @close="showLeagueModal = false"
      />

      <!-- Team Adjustments (collapsible, advanced) -->
      <template v-if="selected.length >= 2">
        <AppCollapsible :title="$t('tournament.settingsPage.teamAdjustments.title')">
          <SettingsTeamAdjustments
            v-model:team-point-adjustments="teamPointAdjustments"
            v-model:team-power-adjustments="teamPowerAdjustments"
            :teams="selectedTeams"
            :has-any-results="false"
            :show-points="format !== 'bracket'"
          />
        </AppCollapsible>
      </template>

      <!-- Same floating action bar as the settings page, always shown here. -->
      <div class="action-bar">
        <AppButton @click="router.push('/tournaments')">
          {{ t("common.cancel") }}
        </AppButton>
        <AppButton
          variant="filled"
          class="action-bar-create"
          :disabled="!canCreate"
          @click="handleCreate"
        >
          {{ t("tournament.create.createBtn") }}
          <AppChip v-if="selected.length >= 2" variant="solid">
            {{ t("common.teams", { n: selected.length }) }}
          </AppChip>
        </AppButton>
      </div>
    </div>

    <DrawCeremony
      v-if="showCeremony && ceremonyContext"
      :title="$t('drawCeremony.title')"
      :context="ceremonyContext"
      :teams="selectedTeams"
      :initial-pots="ceremonyDraw?.pots"
      :fixed-plan="ceremonyDraw?.plan"
      @complete="onCeremonyComplete"
      @cancel="showCeremony = false"
    />
  </div>
</template>

<style scoped>
.ctp-swiss-error {
  margin: 0;
  padding: 0 var(--sp-2);
  font-size: var(--fs-sm);
  color: var(--danger);
}

/* AppField's control slot is itself a flex row, so without `flex: 1` this row
   shrank to its content and left the input at its narrow intrinsic width. */
.name-row {
  display: flex;
  flex: 1;
  min-width: 0;
  align-items: center;
  gap: var(--sp-2);
}

/* Same field as the settings page's name input. */
.name-input {
  flex: 1;
  min-width: 0;
  box-sizing: border-box;
  padding: var(--sp-2) var(--sp-3);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg);
  color: var(--text);
  font-size: var(--fs-base);
  font-weight: 600;
}

/* Floats over the bottom of the page, like the settings page's save bar. */
.action-bar {
  position: sticky;
  bottom: calc(var(--sp-3) + var(--safe-bottom));
  z-index: var(--z-sticky);
  display: flex;
  justify-content: flex-end;
  gap: var(--sp-2);
  margin-top: var(--sp-1);
  padding: var(--sp-2);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  background: var(--surface);
  box-shadow: var(--elev-3);
}
.action-bar-create {
  flex: 1;
  justify-content: center;
}
</style>
