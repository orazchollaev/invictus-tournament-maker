<script setup lang="ts">
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { useRouter } from "vue-router"
import { Palette, Shuffle } from "@lucide/vue"
import { AppButton, AppCard, AppCollapsible, AppIcon, AppPageHeader, AppToggle } from "@/shared/ui"
import { tournamentColorVars } from "@/shared/constants/tournamentColors"
import { randomTournamentName } from "@/shared/composables/useRandomNames"
import CreateFormatConfig from "@/pages/create-tournament/components/CreateFormatConfig.vue"
import CreateFormatSelector from "@/pages/create-tournament/components/CreateFormatSelector.vue"
import ManualDraw from "@/features/draw/components/ManualDraw.vue"
import DrawCeremony from "@/features/draw/components/DrawCeremony.vue"
import GroupDraw from "@/features/draw/components/GroupDraw.vue"
import SettingsTeamAdjustments from "@/features/format/components/SettingsTeamAdjustments.vue"
import TournamentColorPicker from "@/features/format/components/TournamentColorPicker.vue"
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
  color,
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

const colors = computed(() => tournamentColorVars({ name: "", color: color.value }))

const formatKey = computed(() => {
  if (format.value === "group+bracket") return "groupsKo"
  if (format.value === "bracket" && doubleElim.value) return "doubleElim"
  if (format.value === "league" && playoffEnabled.value) return "leagueKo"
  return format.value
})
const summary = computed(() =>
  selected.value.length < 2
    ? t("tournament.create.pickTeams")
    : [
        t("common.teams", { n: selected.value.length }),
        t(`tournament.create.formats.${formatKey.value}`),
      ].join(" · ")
)
/** The button says what is still missing; an impossible format says so by its own rows. */
const createLabel = computed(() => {
  if (selected.value.length < 2) return t("teamSelector.minTeams")
  if (!name.value.trim()) return t("tournament.create.needsName")
  return t("tournament.create.createBtn")
})
</script>

<template>
  <div class="page" :style="colors">
    <!-- During the manual draw the name is settled. -->
    <AppPageHeader
      v-if="showManualDraw"
      :title="name"
      :colors="colors"
      @back="router.push('/tournaments')"
    />
    <AppPageHeader
      v-else
      :title="t('tournaments.newBtn')"
      :subtitle="summary"
      :colors="colors"
      @back="router.push('/tournaments')"
    >
      <template #title>
        <h1 class="visually-hidden">{{ t("tournaments.newBtn") }}</h1>
        <input
          v-model="name"
          class="name-input"
          type="text"
          :placeholder="t('tournament.create.name')"
          :aria-label="t('tournament.create.name')"
          @keyup.enter="handleCreate"
        />
      </template>
      <template #actions>
        <AppButton
          icon-only
          :title="t('tournament.create.randomName')"
          :aria-label="t('tournament.create.randomName')"
          @click="name = randomTournamentName()"
        >
          <AppIcon :icon="Shuffle" size="md" />
        </AppButton>
        <TournamentColorPicker v-model="color" :name="name">
          <template #trigger="{ open }">
            <AppButton variant="filled" aria-haspopup="dialog" @click="open">
              <AppIcon :icon="Palette" size="sm" />
              {{ t("teams.form.color") }}
            </AppButton>
          </template>
        </TournamentColorPicker>
      </template>
    </AppPageHeader>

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
        <TeamSelectorButton
          :teams="allTeams"
          :selected="selected"
          wide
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
          {{ createLabel }}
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
/* The header's title, typed in place. */
.name-input {
  /* What a text field is filled with. */
  --fill-1: transparent;
  width: 100%;
  padding: 0 0 var(--sp-1);
  border: 0;
  border-radius: 0;
  box-shadow: inset 0 -2px color-mix(in srgb, var(--t-ink) 40%, transparent);
  color: var(--t-ink);
  font-size: 30px;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.25;
}
.name-input::placeholder {
  color: var(--t-ink);
  opacity: 0.65;
}
.name-input:focus {
  box-shadow: inset 0 -2px var(--t-accent);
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
  --accent: var(--t-color);
  --accent-hover: color-mix(in srgb, var(--t-ink) 8%, var(--t-color));
  --on-accent: var(--t-ink);
  flex: 1;
  min-height: 52px;
  font-size: var(--fs-md);
}
/* It names what is missing, so it stays readable. */
.action-bar-create:disabled {
  border-color: transparent;
  background: var(--fill-2);
  color: var(--text);
  opacity: 1;
}
</style>
