<script setup lang="ts">
import { ref } from "vue"
import { useI18n } from "vue-i18n"
import { useRouter } from "vue-router"
import { Shuffle } from "@lucide/vue"
import {
  AppButton,
  AppCard,
  AppCollapsible,
  AppField,
  AppIcon,
  AppPageHeader,
  AppToggle,
} from "@/shared/ui"
import { randomTournamentName } from "@/shared/composables/useRandomNames"
import CreateFormatConfig from "@/pages/create-tournament/components/CreateFormatConfig.vue"
import CreateFormatSelector from "@/pages/create-tournament/components/CreateFormatSelector.vue"
import ManualDraw from "@/features/draw/components/ManualDraw.vue"
import DrawCeremony from "@/features/draw/components/DrawCeremony.vue"
import GroupDraw from "@/features/draw/components/GroupDraw.vue"
import SettingsTeamAdjustments from "@/features/format/components/SettingsTeamAdjustments.vue"
import TeamSelectorButton from "@/features/teams/components/TeamSelectorButton.vue"
import TeamSelectorFullscreenModal from "@/features/teams/components/TeamSelectorFullscreenModal.vue"
import { useCreateDraw } from "@/pages/create-tournament/composables/useCreateDraw"
import {
  provideCreateDraft,
  useCreateTournamentDraft,
} from "@/pages/create-tournament/composables/useCreateTournamentDraft"
import { useCreateTournamentSubmit } from "@/pages/create-tournament/composables/useCreateTournamentSubmit"

const { t } = useI18n()
const router = useRouter()

const draft = useCreateTournamentDraft()
provideCreateDraft(draft)
const {
  name,
  selected,
  format,
  groupCount,
  qualifiersPerGroup,
  doubleElim,
  playoffEnabled,
  teamPointAdjustments,
  teamPowerAdjustments,
  allTeams,
  selectedTeams,
  canCreate,
  autoTransfers,
} = draft
const { doCreate } = useCreateTournamentSubmit(draft)
const { showManualDraw, ceremony, handleCreate, onCeremonyComplete } = useCreateDraw(
  draft,
  doCreate
)

const showTeamsFullscreen = ref(false)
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
      <AppCard padding="md" :title="t('tournament.create.name')">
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
        <CreateFormatConfig />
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

      <!-- Team Adjustments (collapsible, advanced) -->
      <template v-if="selected.length >= 2">
        <AppCollapsible :title="$t('tournament.settingsPage.teamAdjustments.title')">
          <AppCard padding="md">
            <SettingsTeamAdjustments
              v-model:team-point-adjustments="teamPointAdjustments"
              v-model:team-power-adjustments="teamPowerAdjustments"
              :teams="selectedTeams"
              :has-any-results="false"
              :show-points="format !== 'bracket'"
            />
          </AppCard>
        </AppCollapsible>
      </template>

      <!-- Leaving is the header's back button; this bar only creates. -->
      <div class="action-bar">
        <AppButton
          variant="filled"
          size="md"
          class="action-bar-create"
          :disabled="!canCreate"
          @click="handleCreate"
        >
          {{ t("tournament.create.createBtn") }}
        </AppButton>
      </div>
    </div>

    <DrawCeremony
      v-if="ceremony"
      :title="$t('drawCeremony.title')"
      :context="ceremony.context"
      :teams="selectedTeams"
      :initial-pots="ceremony.pots"
      :fixed-plan="ceremony.plan"
      @complete="onCeremonyComplete"
      @cancel="ceremony = null"
    />
  </div>
</template>

<style scoped>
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

/* Stays at the bottom of the screen while the form scrolls under it. */
.action-bar {
  position: sticky;
  bottom: 0;
  z-index: var(--z-sticky);
  display: flex;
  justify-content: flex-end;
  gap: var(--sp-2);
  margin-top: var(--sp-1);
  padding: var(--sp-2) 0 calc(var(--sp-2) + var(--safe-bottom));
  background: var(--bg);
}
.action-bar-create {
  flex: 1;
  justify-content: center;
}
</style>
