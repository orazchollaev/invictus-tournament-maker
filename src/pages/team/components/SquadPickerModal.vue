<script setup lang="ts">
/**
 * Fills a squad from players that already exist — free agents from a player
 * pack, or, with "All players", someone else's squad. Rows toggle on tap so
 * a whole line-up can be picked in one go and added together.
 */
import { computed, ref, watch } from "vue"
import { useI18n } from "vue-i18n"
import { Check } from "@lucide/vue"
import {
  AppButton,
  AppButtonGroup,
  AppCard,
  AppChip,
  AppIcon,
  AppModal,
  AppPagination,
  AppSearchInput,
  AppSubTabBar,
} from "@/shared/ui"
import { useModal } from "@/shared/composables/useModal"
import { useTeamsStore } from "@/data/teams/store"
import { usePlayersStore } from "@/data/players/store"
import { PLAYER_POSITIONS, type PlayerPosition } from "@/domain/types/player"
import { pickablePlayers, type PickScope } from "../utils/pickPlayers"
import PlayerAvatar from "@/features/players/components/PlayerAvatar.vue"

const props = defineProps<{ teamId: string }>()
const emit = defineEmits<{ close: [] }>()

const { t } = useI18n()
const store = usePlayersStore()
const teamsStore = useTeamsStore()
const modal = ref<InstanceType<typeof AppModal> | null>(null)
useModal(() => modal.value?.close())

// Opens on "All players" when there is no free agent to show — an empty
// list behind a toggle reads as "nothing here" rather than "look elsewhere".
const scope = ref<PickScope>(store.freeAgents().length ? "free" : "all")
const position = ref<PlayerPosition | "all">("all")
const query = ref("")
const selected = ref(new Set<string>())

const scopeOptions = computed(() => [
  { value: "free", label: t("players.pick.scopeFree") },
  { value: "all", label: t("players.pick.scopeAll") },
])

const positionFilters = computed(() => [
  { value: "all", label: t("settings.sampleData.all") },
  ...PLAYER_POSITIONS.map((p) => ({ value: p, label: p })),
])

const teamsById = computed(() => new Map(teamsStore.teams.map((tm) => [tm.id, tm])))

const candidates = computed(() =>
  pickablePlayers(store.players, {
    teamId: props.teamId,
    scope: scope.value,
    position: position.value,
    query: query.value,
  })
)

// A pack holds hundreds of players; one page of rows at a time keeps the
// drawer quick to open and to scroll on a phone.
const PAGE_SIZE = 30
const page = ref(1)
watch(candidates, () => (page.value = 1))
const paged = computed(() =>
  candidates.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE)
)

const squadSize = computed(() => store.byTeam(props.teamId).length)

function toggle(id: string) {
  const next = new Set(selected.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  selected.value = next
}

function add() {
  if (!selected.value.size) return
  store.assignToTeam([...selected.value], props.teamId)
  modal.value?.close()
}
</script>

<template>
  <AppModal ref="modal" :title="t('players.pick.title')" @close="emit('close')">
    <div class="picker">
      <AppButtonGroup v-model="scope" :options="scopeOptions" block />
      <AppSearchInput v-model="query" :placeholder="t('players.searchPlaceholder')" />
      <AppSubTabBar v-model="position" :options="positionFilters" size="sm" class="positions" />

      <p v-if="!candidates.length" class="empty">
        {{ scope === "free" ? t("players.pick.emptyFree") : t("players.noMatch") }}
      </p>

      <AppCard v-else variant="outlined">
        <ul class="rows">
          <li v-for="p in paged" :key="p.id">
            <button
              type="button"
              class="row"
              :class="{ picked: selected.has(p.id) }"
              :aria-pressed="selected.has(p.id)"
              @click="toggle(p.id)"
            >
              <span class="tick" aria-hidden="true">
                <AppIcon v-if="selected.has(p.id)" :icon="Check" size="xs" />
              </span>
              <PlayerAvatar
                :name="p.name"
                :color="teamsById.get(p.teamId)?.color ?? '#999'"
                :number="p.number"
                :image="p.image"
                :face="p.face"
                :size="28"
              />
              <span class="main">
                <span class="name">{{ p.name }}</span>
                <span class="team">
                  {{ teamsById.get(p.teamId)?.name ?? t("players.freeAgent") }}
                </span>
              </span>
              <AppChip square size="xs" class="pos" :title="t(`players.positions.${p.position}`)">
                {{ p.position }}
              </AppChip>
              <AppChip square size="xs" class="power">{{ p.power }}</AppChip>
            </button>
          </li>
        </ul>
      </AppCard>

      <AppPagination v-model="page" :total-items="candidates.length" :page-size="PAGE_SIZE" />
    </div>

    <template #footer>
      <AppButton variant="filled" :disabled="!selected.size" @click="add">
        {{ t("players.pick.addSelected", { n: selected.size }) }}
      </AppButton>
      <AppButton @click="modal?.close()">{{ t("common.cancel") }}</AppButton>
      <span class="squad-size">{{ t("players.pick.squadSize", { n: squadSize }) }}</span>
    </template>
  </AppModal>
</template>

<style scoped>
.picker {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}

.positions {
  align-self: flex-start;
}

.empty {
  margin: var(--sp-4) 0;
  text-align: center;
  color: var(--text-muted);
  font-size: var(--fs-sm);
}

/* Rows sit inside one grouped card, split by hairlines. */
.rows {
  margin: 0;
  padding: 0;
  list-style: none;
}
.rows > li + li {
  border-top: 1px solid var(--border-light);
}

.row {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  width: 100%;
  padding: var(--sp-2) var(--sp-3);
  border: none;
  border-radius: 0;
  background: none;
  color: var(--text);
  font-family: var(--font-ui);
  text-align: start;
  cursor: pointer;
}
.row:hover {
  background: var(--bg-hover);
  border-color: transparent;
  color: var(--text);
  box-shadow: none;
}
.row.picked {
  background: var(--accent-subtle);
}

.tick {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  border: 1.5px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--on-accent);
}
.row.picked .tick {
  border-color: var(--accent);
  background: var(--accent);
}

.main {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}

.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--fs-base);
  font-weight: 600;
}

.team {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--fs-xs);
  color: var(--text-muted);
}

.pos {
  min-width: 30px;
  justify-content: center;
  flex-shrink: 0;
}

.power {
  min-width: 26px;
  justify-content: center;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

.squad-size {
  margin-inline-start: auto;
  align-self: center;
  font-size: var(--fs-xs);
  color: var(--text-muted);
}
</style>
