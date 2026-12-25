<script setup lang="ts">
import { defineAsyncComponent, ref } from "vue"
import { useI18n } from "vue-i18n"
import { phaseErrorText } from "@/features/format/utils/phaseErrorText"
import {
  House,
  LayoutGrid,
  LayoutTemplate,
  List,
  Scale,
  Shuffle,
  Trophy,
  Workflow,
} from "@lucide/vue"
import { AppConfigButton } from "@/shared/ui"
import type { PortableFormat } from "@/domain"
import DrawRulesModal from "@/features/format/components/DrawRulesModal.vue"
import GroupConfigModal from "@/features/format/components/GroupConfigModal.vue"
import KnockoutConfigModal from "@/features/format/components/KnockoutConfigModal.vue"
import LeagueConfigModal from "@/features/format/components/LeagueConfigModal.vue"
import SwissConfigModal from "@/features/format/components/SwissConfigModal.vue"
import VenueConfigModal from "@/features/format/components/VenueConfigModal.vue"
import { useCreateDraft } from "../composables/useCreateTournamentDraft"
import { useFormatTemplate } from "../composables/useFormatTemplate"
import CreateTemplateSheet from "./CreateTemplateSheet.vue"

/**
 * The rows under the format cards and the windows they open. Each window edits
 * its own copy and writes back to the draft only when the user hits Save;
 * closing any other way discards it.
 */
// Lazy: the blueprint editor pulls in Vue Flow, and most visits to this page
// never open it.
const PhaseGraphModal = defineAsyncComponent(
  () => import("@/features/phases/components/PhaseGraphModal.vue")
)

type ConfigWindow =
  "templates" | "phases" | "group" | "knockout" | "league" | "swiss" | "venue" | "drawRules"

const { t } = useI18n()
const open = ref<ConfigWindow | null>(null)

const draft = useCreateDraft()
const {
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
  selectedTeams,
  swissErrors,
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
  hasFinal,
  venueConfigSummary,
  drawRules,
  hasDrawRules,
  drawRulesSummary,
  drawRulesGroupCount,
} = draft
const { applyTemplate, savePhaseGraph, currentFormat, templateSummary } = useFormatTemplate(draft)

function onTemplate(format: PortableFormat) {
  open.value = null
  void applyTemplate(format)
}
</script>

<template>
  <div class="config-button-stack">
    <AppConfigButton
      :icon="LayoutTemplate"
      :label="t('templates.button')"
      :summary="templateSummary"
      @click="open = 'templates'"
    />
    <AppConfigButton
      v-if="format === 'custom'"
      :icon="Workflow"
      :label="t('tournament.phases.button')"
      :summary="phasesSummary"
      @click="open = 'phases'"
    />
    <p
      v-for="err in phaseGraphErrors"
      :key="err.code + (err.phaseId ?? err.edgeId ?? '')"
      class="config-error"
    >
      {{ phaseErrorText(t, err) }}
    </p>
    <AppConfigButton
      v-if="format === 'group+bracket'"
      :icon="LayoutGrid"
      :label="t('tournament.create.config.group')"
      :summary="groupConfigSummary"
      @click="open = 'group'"
    />
    <AppConfigButton
      v-if="format === 'league'"
      :icon="List"
      :label="t('tournament.create.config.league')"
      :summary="leagueConfigSummary"
      @click="open = 'league'"
    />
    <AppConfigButton
      v-if="format === 'swiss'"
      :icon="Shuffle"
      :label="t('tournament.create.config.swiss')"
      :summary="swissConfigSummary"
      @click="open = 'swiss'"
    />
    <p v-for="key in swissErrors" :key="key" class="config-error">
      {{ t(`tournament.create.swissConfig.errors.${key}`, { teams: selected.length }) }}
    </p>
    <AppConfigButton
      v-if="(format !== 'league' && format !== 'swiss' && format !== 'custom') || playoffEnabled"
      :icon="Trophy"
      :label="t('tournament.create.config.knockout')"
      :summary="knockoutConfigSummary"
      @click="open = 'knockout'"
    />
    <AppConfigButton
      v-if="hasDrawRules"
      :icon="Scale"
      :label="t('drawRules.title')"
      :summary="drawRulesSummary"
      @click="open = 'drawRules'"
    />
    <AppConfigButton
      :icon="House"
      :label="t('tournament.venue.title')"
      :summary="venueConfigSummary"
      @click="open = 'venue'"
    />
  </div>

  <DrawRulesModal
    v-if="open === 'drawRules'"
    :rules="drawRules"
    :teams="selectedTeams"
    :group-count="drawRulesGroupCount"
    has-knockout
    :seeded="drawType === 'seeded'"
    @save="drawRules = $event"
    @close="open = null"
  />

  <VenueConfigModal
    v-else-if="open === 'venue'"
    :home-advantage="homeAdvantage"
    :neutral-final="neutralFinal"
    :show-neutral-final="hasFinal"
    @save="applyVenueConfig"
    @close="open = null"
  />

  <CreateTemplateSheet
    v-else-if="open === 'templates'"
    :current="currentFormat"
    @apply="onTemplate"
    @close="open = null"
  />
  <PhaseGraphModal
    v-else-if="open === 'phases'"
    :draft="phaseGraph"
    :team-count="selected.length"
    @save="savePhaseGraph"
    @close="open = null"
  />

  <GroupConfigModal
    v-else-if="open === 'group'"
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
    @close="open = null"
  />

  <KnockoutConfigModal
    v-else-if="open === 'knockout'"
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
    :bracket-team-count="bracketTeamCount"
    :team-count="selected.length"
    @save="applyKnockoutConfig"
    @close="open = null"
  />

  <SwissConfigModal
    v-else-if="open === 'swiss'"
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
    @close="open = null"
  />

  <LeagueConfigModal
    v-else-if="open === 'league'"
    :league-leg-mode="leagueLegMode"
    :tier-count="tierCount"
    :tier-assignments="tierAssignments"
    :promotion-count="promotionCount"
    :promotion-playoff-size="promotionPlayoffSize"
    :tiebreaker="tiebreaker"
    :win-points="winPoints"
    :draw-points="drawPoints"
    :loss-points="lossPoints"
    :field-teams="selectedTeams"
    :team-count="selected.length"
    @save="applyLeagueConfig"
    @close="open = null"
  />
</template>

<style scoped>
.config-error {
  margin: 0;
  padding: 0 var(--sp-2);
  font-size: var(--fs-sm);
  color: var(--danger);
}
</style>
