<script setup lang="ts">
/** The roster on TeamDetailPage, a card per position. Tapping a player lists
 * what can be done with them; adding, picking from the player list and
 * generating open from the page header, which sets `dialog`. */
import { ref, computed } from "vue"
import { useRouter } from "vue-router"
import { useI18n } from "vue-i18n"
import { AppButton, AppCard, AppIcon, AppListItem, AppPowerBadge, AppSheet } from "@/shared/ui"
import { Pencil, Sparkles, Trash2, UserMinus, UserRound } from "@lucide/vue"
import { usePlayersStore } from "@/data/players/store"
import GeneratePlayersModal from "@/features/players/components/GeneratePlayersModal.vue"
import PlayerAvatar from "@/features/players/components/PlayerAvatar.vue"
import PlayerFormModal from "@/features/players/components/PlayerFormModal.vue"
import { POSITION_COLORS } from "@/features/players/utils/positionColors"
import SquadPickerModal from "./SquadPickerModal.vue"
import type { SquadDialog } from "../composables/useTeamDetailTabs"
import { PLAYER_POSITIONS, type Player } from "@/domain/types/player"

const props = defineProps<{ teamId: string; teamColor: string }>()
const dialog = defineModel<SquadDialog | null>("dialog", { required: true })

const { t } = useI18n()
const router = useRouter()
const playersStore = usePlayersStore()

const squad = computed(() => playersStore.byTeam(props.teamId))
const groups = computed(() =>
  PLAYER_POSITIONS.map((position) => ({
    position,
    players: squad.value.filter((p) => p.position === position),
  })).filter((g) => g.players.length)
)

const editingPlayer = ref<Player | null>(null)

const selected = ref<Player | null>(null)
const sheet = ref<InstanceType<typeof AppSheet> | null>(null)
const actions = [
  {
    label: "players.openPage",
    icon: UserRound,
    run: (p: Player) => router.push(`/players/${p.id}`),
  },
  { label: "common.edit", icon: Pencil, run: (p: Player) => (editingPlayer.value = p) },
  {
    label: "players.pick.release",
    icon: UserMinus,
    run: (p: Player) => playersStore.release(p.id),
  },
  {
    label: "common.delete",
    icon: Trash2,
    danger: true,
    run: (p: Player) => playersStore.remove(p.id),
  },
]
function runAction(run: (p: Player) => unknown) {
  const player = selected.value
  // Once the sheet is gone, so a form never opens on top of it.
  sheet.value?.close(() => player && run(player))
}
</script>

<template>
  <AppCard v-for="g in groups" :key="g.position" :title="t(`players.positions.${g.position}`)">
    <template #actions>
      <span class="count">{{ g.players.length }}</span>
    </template>
    <div class="t-list-group">
      <AppListItem
        v-for="p in g.players"
        :key="p.id"
        :title="p.name"
        :subtitle="p.number ? `#${p.number}` : undefined"
        @open="selected = p"
      >
        <template #lead>
          <PlayerAvatar
            :name="p.name"
            :color="teamColor"
            :number="p.number"
            :image="p.image"
            :face="p.face"
            :size="36"
          />
        </template>
        <template #trail>
          <AppPowerBadge :value="p.power" :color="POSITION_COLORS[p.position]" />
        </template>
      </AppListItem>
    </div>
  </AppCard>

  <AppCard v-if="!squad.length" padding="md">
    <div class="empty">
      <p>{{ t("players.emptyOnTeam") }}</p>
      <AppButton @click="dialog = 'generate'">
        <AppIcon :icon="Sparkles" size="xs" />
        {{ t("players.generate.buttonLabel") }}
      </AppButton>
    </div>
  </AppCard>

  <AppSheet
    v-if="selected"
    ref="sheet"
    :title="selected.name"
    width="380px"
    @close="selected = null"
  >
    <div class="actions">
      <button
        v-for="a in actions"
        :key="a.label"
        type="button"
        class="action"
        :class="{ 'action--danger': a.danger }"
        @click="runAction(a.run)"
      >
        <AppIcon :icon="a.icon" size="lg" />
        {{ t(a.label) }}
      </button>
    </div>
  </AppSheet>

  <PlayerFormModal v-if="dialog === 'add'" :team-id="teamId" @close="dialog = null" />
  <SquadPickerModal v-if="dialog === 'pick'" :team-id="teamId" @close="dialog = null" />
  <GeneratePlayersModal v-if="dialog === 'generate'" :team-id="teamId" @close="dialog = null" />
  <PlayerFormModal v-if="editingPlayer" :player="editingPlayer" @close="editingPlayer = null" />
</template>

<style scoped>
.count {
  font-size: var(--fs-xs);
  font-weight: 400;
  letter-spacing: normal;
  color: var(--text-muted);
}

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-3);
  padding: var(--sp-4) 0;
  color: var(--text-muted);
  text-align: center;
}
.empty p {
  margin: 0;
}

.actions {
  padding-bottom: var(--safe-bottom);
}
.action,
.action:hover {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  width: 100%;
  min-height: 52px;
  padding: 0 var(--sp-4);
  border: 0;
  border-radius: 0;
  background: none;
  box-shadow: none;
  color: var(--text);
  font-size: var(--fs-base);
}
.action + .action {
  border-top: 1px solid var(--border-light);
}
.action:active {
  background: var(--bg-hover);
}
.action--danger,
.action--danger:hover {
  color: var(--danger);
}
.action:focus-visible {
  box-shadow: inset var(--focus-ring);
}
</style>
