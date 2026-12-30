<script setup lang="ts">
/**
 * Tournament settings, in the order people reach for them: what it is called,
 * who plays (and the draw), the format, per-team adjustments, then reset and
 * delete. Every edit lands in a draft; the Save bar appears only while there
 * is something to save, and leaving with unsaved changes asks first.
 */
import { ref, computed } from "vue"
import { onBeforeRouteLeave, useRoute, useRouter } from "vue-router"
import { useI18n } from "vue-i18n"
import { Save, Trophy } from "@lucide/vue"
import { useTeamsStore } from "@/data/teams/store"
import { useTournamentStore } from "@/data/tournament/store"
import ManualDraw from "@/features/draw/components/ManualDraw.vue"
import GroupDraw from "@/features/draw/components/GroupDraw.vue"
import {
  AppButton,
  AppCard,
  AppEmptyState,
  AppField,
  AppIcon,
  AppModal,
  AppPageHeader,
} from "@/shared/ui"
import SettingsCalendarCard from "@/pages/tournament-settings/components/SettingsCalendarCard.vue"
import SettingsLinksCard from "@/pages/tournament-settings/components/SettingsLinksCard.vue"
import SettingsDangerZone from "@/pages/tournament-settings/components/SettingsDangerZone.vue"
import SettingsFormatCard from "@/pages/tournament-settings/components/SettingsFormatCard.vue"
import SettingsTeamAdjustments from "@/features/format/components/SettingsTeamAdjustments.vue"
import SettingsTeamsCard from "@/pages/tournament-settings/components/SettingsTeamsCard.vue"
import TournamentColorPicker from "@/features/format/components/TournamentColorPicker.vue"
import type { DrawType } from "@/domain/types/tournament"
import { useTournamentSettingsDraft } from "@/pages/tournament-settings/composables/useTournamentSettingsDraft"
import { tournamentColorVars } from "@/shared/constants/tournamentColors"
import { useUnsavedChangesGuard } from "@/shared/composables/useUnsavedChangesGuard"
import { showAlert, showConfirm } from "@/shared/composables/useDialog"

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const teamsStore = useTeamsStore()
const store = useTournamentStore()

const tournamentId = computed(() => route.params.id as string)
const tournament = computed(() => store.getById(tournamentId.value))
const allTeams = computed(() => teamsStore.teams)
const hasAnyResults = computed(() => store.hasAnyResults(tournamentId.value))

const draft = useTournamentSettingsDraft(tournamentId, tournament)

const seasonCount = computed(
  () => store.tournaments.filter((tn) => tn.name === tournament.value?.name).length
)
const winnerTeam = computed(() => allTeams.value.find((tm) => tm.id === tournament.value?.winnerId))
const createdOn = computed(() =>
  tournament.value ? new Date(tournament.value.createdAt).toLocaleDateString() : ""
)
const localTeams = computed(() =>
  allTeams.value.filter((tm) => draft.teamIds.value.includes(tm.id))
)

// ── Draw ─────────────────────────────────────────────────────────
// A redraw works on the saved tournament, so pending edits (a team added or
// removed above all) are saved first — otherwise the new draw would ignore them.
const showManualDraw = ref(false)

async function onRedraw(mode: DrawType) {
  if (mode === "manual") {
    if (draft.hasChanges.value) draft.save()
    showManualDraw.value = true
    return
  }
  const ok = await showConfirm(t("tournament.settingsPage.drawMethod.redrawConfirm"), {
    confirmLabel: t("tournament.settingsPage.drawMethod.redrawConfirmLabel"),
  })
  if (!ok) return
  if (draft.hasChanges.value) draft.save()
  store.redrawTournament(tournamentId.value, mode === "seeded")
}

function onManualConfirm(orderedIds: string[]) {
  showManualDraw.value = false
  store.redrawTournament(tournamentId.value, false, orderedIds)
}

// ── Save / leave ─────────────────────────────────────────────────
function save() {
  draft.save()
  router.push(`/tournaments/${tournamentId.value}`)
}

// The calendar, the links, a redraw and a reset act at once, without the Save
// bar, so they are written on the way out. Results that were already waiting for
// the tournament page's own Save are left for it.
const hadUnsaved = store.hasUnsaved(tournamentId.value)
onBeforeRouteLeave(async () => {
  if (hadUnsaved || !store.hasUnsaved(tournamentId.value)) return
  if (!(await store.saveNow(tournamentId.value))) void showAlert(t("tournament.saveFailed"))
})

const leaveModal = ref<InstanceType<typeof AppModal> | null>(null)
let leaveChoice: "leave" | "save-leave" | "stay" = "stay"

// Every way out of the prompt plays the exit animation first; the choice is
// handed to the guard once the modal has gone (see @close).
function dismissLeave(choice: typeof leaveChoice) {
  leaveChoice = choice
  leaveModal.value?.close()
}

const { open: showLeaveModal, choose: chooseLeave } = useUnsavedChangesGuard({
  hasChanges: draft.hasChanges,
  onSave: draft.save,
})

function onLeaveClosed() {
  const choice = leaveChoice
  leaveChoice = "stay"
  chooseLeave(choice)
}
</script>

<template>
  <div class="page">
    <AppCard v-if="!tournament" padding="md">
      <AppEmptyState :description="t('tournament.settingsPage.notFound')">
        <template #action>
          <AppButton @click="router.push('/tournaments')">
            {{ t("tournament.settingsPage.backToTournaments") }}
          </AppButton>
        </template>
      </AppEmptyState>
    </AppCard>

    <template v-else>
      <AppPageHeader
        :title="t('tournament.settingsPage.title')"
        :subtitle="`${tournament.name} · ${t('tournament.header.season', { n: tournament.season })}`"
        :colors="tournamentColorVars({ name: tournament.name, color: draft.color.value })"
        @back="router.push(`/tournaments/${tournamentId}`)"
      />

      <!-- Manual draw takes over the page while it is open -->
      <AppCard v-if="showManualDraw" padding="md">
        <GroupDraw
          v-if="draft.isGroupFormat.value"
          :teams="localTeams"
          :group-count="draft.groupCount.value"
          @confirm="onManualConfirm"
          @cancel="showManualDraw = false"
        />
        <ManualDraw
          v-else
          :teams="localTeams"
          @confirm="onManualConfirm"
          @cancel="showManualDraw = false"
        />
      </AppCard>

      <div v-else class="stack">
        <AppCard padding="md" :title="t('tournament.settingsPage.tournamentName.title')">
          <AppField
            layout="stack"
            :hint="
              seasonCount > 1
                ? t('tournament.settingsPage.tournamentName.hint', { n: seasonCount })
                : undefined
            "
          >
            <input
              v-model="draft.name.value"
              class="name-input"
              type="text"
              :placeholder="tournament.name"
              :aria-label="t('tournament.settingsPage.tournamentName.title')"
            />
          </AppField>

          <TournamentColorPicker
            v-model="draft.color.value"
            :name="tournament.name"
            class="color-field"
          />

          <p class="meta">
            {{ t("tournament.header.teams", { n: tournament.teamIds.length }) }} ·
            {{ t("tournament.header.created", { date: createdOn }) }}
          </p>
          <p v-if="winnerTeam" class="meta meta--champion">
            <AppIcon :icon="Trophy" size="xs" />
            <span :style="{ color: winnerTeam.color }">{{ winnerTeam.name }}</span>
            {{ t("tournament.settingsPage.info.champion") }}
          </p>
        </AppCard>

        <SettingsTeamsCard
          v-if="tournament.format !== 'custom'"
          v-model:team-ids="draft.teamIds.value"
          :tournament="tournament"
          :all-teams="allTeams"
          :has-any-results="hasAnyResults"
          @redraw="onRedraw"
        />

        <SettingsFormatCard
          :draft="draft"
          :tournament="tournament"
          :has-any-results="hasAnyResults"
          @open-manual-draw="showManualDraw = true"
        />

        <AppCard padding="md" :title="t('tournament.settingsPage.teamAdjustments.title')">
          <SettingsTeamAdjustments
            v-model:team-point-adjustments="draft.teamPointAdjustments.value"
            v-model:team-power-adjustments="draft.teamPowerAdjustments.value"
            :teams="localTeams"
            :has-any-results="hasAnyResults"
            :show-points="draft.isLeagueFormat.value || draft.isGroupFormat.value"
          />
        </AppCard>

        <SettingsCalendarCard :tournament="tournament" />

        <SettingsLinksCard
          v-if="!tournament.tiers?.length"
          :tournament="tournament"
          :teams="allTeams"
        />

        <SettingsDangerZone :tournament-id="tournamentId" />
      </div>

      <Transition name="save-bar">
        <div v-if="draft.hasChanges.value && !showManualDraw" class="save-bar">
          <AppButton @click="router.push(`/tournaments/${tournamentId}`)">
            {{ t("common.cancel") }}
          </AppButton>
          <AppButton variant="filled" class="save-bar-save" @click="save">
            <AppIcon :icon="Save" size="sm" />
            {{ t("tournament.settingsPage.saveChanges") }}
          </AppButton>
        </div>
      </Transition>
    </template>

    <AppModal
      v-if="showLeaveModal"
      ref="leaveModal"
      :title="t('tournament.settingsPage.unsavedChanges.title')"
      width="360px"
      @close="onLeaveClosed"
    >
      <p class="leave-msg">{{ t("tournament.settingsPage.unsavedChanges.message") }}</p>
      <div class="modal-actions">
        <AppButton @click="dismissLeave('leave')">
          {{ t("tournament.settingsPage.unsavedChanges.leave") }}
        </AppButton>
        <AppButton variant="filled" @click="dismissLeave('save-leave')">
          {{ t("tournament.settingsPage.unsavedChanges.saveAndLeave") }}
        </AppButton>
        <AppButton @click="dismissLeave('stay')">
          {{ t("tournament.settingsPage.unsavedChanges.close") }}
        </AppButton>
      </div>
    </AppModal>
  </div>
</template>

<style scoped>
.page {
  /* Room for the save bar, so it never covers the last card. */
  padding-bottom: calc(var(--sp-6) * 2 + var(--safe-bottom));
}

.name-input {
  width: 100%;
  box-sizing: border-box;
  padding: var(--sp-2) var(--sp-3);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg);
  color: var(--text);
  font-size: var(--fs-base);
  font-weight: 600;
}

.color-field {
  margin-top: var(--sp-3);
}

.meta {
  display: flex;
  align-items: center;
  gap: var(--sp-1);
  margin: var(--sp-3) 0 0;
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
.meta--champion {
  margin-top: var(--sp-1);
}
.meta--champion span {
  font-weight: 600;
}

/* Floats over the bottom of the page while there are unsaved changes. */
.save-bar {
  position: sticky;
  bottom: calc(var(--sp-3) + var(--safe-bottom));
  z-index: var(--z-sticky);
  display: flex;
  justify-content: flex-end;
  gap: var(--sp-2);
  margin-top: var(--sp-4);
  padding: var(--sp-2);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  background: var(--surface);
  box-shadow: var(--elev-3);
}
.save-bar-save {
  flex: 1;
  justify-content: center;
}

.save-bar-enter-active,
.save-bar-leave-active {
  transition:
    opacity var(--dur-fast) var(--ease),
    transform var(--dur-fast) var(--ease);
}
.save-bar-enter-from,
.save-bar-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

.leave-msg {
  margin: 0 0 var(--sp-5);
  font-size: var(--fs-base);
  line-height: 1.5;
  color: var(--text-muted);
}

@media (prefers-reduced-motion: reduce) {
  .save-bar-enter-active,
  .save-bar-leave-active {
    transition: none;
  }
}
</style>
