<script setup lang="ts">
/**
 * The predictions game tab. Picks are made before the first match and lock
 * once one is played; from then on the score grows with the results. A share
 * code carries the picks to a friend, whose code pasted back here joins the
 * comparison table.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { useI18n } from "vue-i18n"
import { Copy, Lock, Trash2, UserPlus } from "@lucide/vue"
import { AppButton, AppCard, AppField, AppIcon } from "@/components/ui"
import type { Team } from "@/modules/teams/types"
import type { PredictionPicks, Tournament } from "@/modules/tournament/types"
import {
  decodePicks,
  encodePicks,
  hasPicks,
  hasPlayedMatch,
  predictionShape,
  scorePredictions,
} from "@/engine"
import { useTournamentStore } from "@/modules/tournament/store"
import { showAlert } from "@/composables/useDialog"
import PredictionsPicks from "./PredictionsPicks.vue"

const props = defineProps<{ tournament: Tournament; teams: Team[] }>()

const { t } = useI18n()
const store = useTournamentStore()

const shape = computed(() => predictionShape(props.tournament))
/**
 * Taps change a local copy; the store hears about it once the tapping stops.
 * Each store write clones the whole tournament, which a burst of taps through
 * a table's order made felt.
 */
const draft = ref<{ id: string; picks: PredictionPicks } | null>(null)
const COMMIT_DELAY_MS = 600
let commitTimer: ReturnType<typeof setTimeout> | undefined

const picks = computed<PredictionPicks>(() =>
  draft.value?.id === props.tournament.id
    ? draft.value.picks
    : (props.tournament.predictions?.picks ?? {})
)
const locked = computed(() => hasPlayedMatch(props.tournament))
const score = computed(() => scorePredictions(props.tournament, picks.value))

function updatePicks(next: PredictionPicks) {
  draft.value = { id: props.tournament.id, picks: next }
  clearTimeout(commitTimer)
  commitTimer = setTimeout(commitPicks, COMMIT_DELAY_MS)
}

function commitPicks() {
  clearTimeout(commitTimer)
  const pending = draft.value
  if (!pending) return
  draft.value = null
  store.setPredictionPicks(pending.id, pending.picks)
}

/** Going to the background saves unsaved tournaments, so the picks go in first. */
function onVisibility() {
  if (document.visibilityState !== "hidden" || !draft.value) return
  const id = draft.value.id
  commitPicks()
  void store.saveNow(id)
}

watch(() => props.tournament.id, commitPicks)
onMounted(() => document.addEventListener("visibilitychange", onVisibility))
onBeforeUnmount(() => {
  document.removeEventListener("visibilitychange", onVisibility)
  commitPicks()
})

const code = computed(() =>
  hasPicks(picks.value) ? encodePicks(props.tournament, picks.value, props.teams) : ""
)

async function copyCode() {
  try {
    await navigator.clipboard.writeText(code.value)
    await showAlert(t("predictions.copied"))
  } catch {
    await showAlert(code.value)
  }
}

const friendName = ref("")
const friendCode = ref("")

async function addFriend() {
  const decoded = decodePicks(props.tournament, friendCode.value, props.teams)
  if (!decoded || !friendName.value.trim()) {
    await showAlert(t("predictions.badCode"))
    return
  }
  store.addPredictionFriend(props.tournament.id, friendName.value, decoded)
  friendName.value = ""
  friendCode.value = ""
}

const board = computed(() =>
  [
    { name: t("predictions.you"), you: true, score: score.value },
    ...(props.tournament.predictions?.friends ?? []).map((f) => ({
      name: f.name,
      you: false,
      score: scorePredictions(props.tournament, f.picks),
    })),
  ].sort((a, b) => b.score.total - a.score.total)
)
</script>

<template>
  <div v-if="shape" class="pred">
    <AppCard padding="md">
      <div class="pred-score">
        <div>
          <div class="pred-score-label">{{ t("predictions.score") }}</div>
          <div class="pred-score-value">
            {{ t("predictions.points", { n: score.total }) }}
            <span class="pred-muted">/ {{ score.max }}</span>
          </div>
        </div>
        <p class="pred-muted pred-note">
          <AppIcon v-if="locked" :icon="Lock" size="xs" />
          {{ locked ? t("predictions.locked") : t("predictions.intro") }}
        </p>
      </div>
      <p v-if="score.started" class="pred-muted pred-breakdown">
        {{
          t("predictions.breakdown", {
            tables: score.tables,
            reach: score.reach,
            champion: score.champion,
          })
        }}
      </p>
    </AppCard>

    <AppCard padding="md">
      <template #title>{{ t("predictions.yourPicks") }}</template>
      <PredictionsPicks
        :shape="shape"
        :picks="picks"
        :teams="teams"
        :all-team-ids="tournament.teamIds"
        :locked="locked"
        @update:picks="updatePicks"
      />
      <p v-if="locked && !hasPicks(picks)" class="pred-muted">{{ t("predictions.noPicks") }}</p>
    </AppCard>

    <AppCard padding="md">
      <template #title>{{ t("predictions.compare") }}</template>
      <p class="pred-muted">{{ t("predictions.compareHint") }}</p>

      <div v-if="code" class="pred-code">
        <input
          :value="code"
          readonly
          class="pred-code-input"
          @focus="($event.target as HTMLInputElement).select()"
        />
        <AppButton size="sm" @click="copyCode">
          <AppIcon :icon="Copy" size="sm" />
          {{ t("predictions.copyCode") }}
        </AppButton>
      </div>

      <div class="pred-add">
        <AppField :label="t('predictions.friendName')" layout="stack">
          <input v-model="friendName" type="text" maxlength="40" />
        </AppField>
        <AppField :label="t('predictions.friendCode')" layout="stack">
          <input v-model="friendCode" type="text" />
        </AppField>
        <AppButton
          size="sm"
          :disabled="!friendName.trim() || !friendCode.trim()"
          @click="addFriend"
        >
          <AppIcon :icon="UserPlus" size="sm" />
          {{ t("predictions.addFriend") }}
        </AppButton>
      </div>

      <ol v-if="board.length > 1" class="pred-board">
        <li
          v-for="(row, i) in board"
          :key="row.name + i"
          class="pred-board-row"
          :class="{ 'pred-board-row--you': row.you }"
        >
          <span class="pred-rank">{{ i + 1 }}</span>
          <span class="pred-name">{{ row.name }}</span>
          <span class="pred-pts">{{ row.score.total }}</span>
          <AppButton
            v-if="!row.you"
            icon-only
            size="sm"
            variant="text"
            :aria-label="t('common.delete')"
            @click="store.removePredictionFriend(tournament.id, row.name)"
          >
            <AppIcon :icon="Trash2" size="sm" />
          </AppButton>
        </li>
      </ol>
    </AppCard>
  </div>
</template>

<style scoped>
.pred {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.pred-muted {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
.pred-score {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
}
.pred-score-label {
  font-size: var(--fs-xs);
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
}
.pred-score-value {
  font-size: 24px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
.pred-note {
  display: flex;
  align-items: center;
  gap: 4px;
  max-width: 320px;
}
.pred-breakdown {
  margin-top: var(--sp-2);
}
.pred-code {
  display: flex;
  gap: var(--sp-2);
  margin: var(--sp-3) 0;
}
.pred-code-input {
  flex: 1;
  min-width: 0;
  font-family: var(--font-mono);
  font-size: var(--fs-xs);
}
.pred-add {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--sp-2);
  margin-top: var(--sp-3);
}
.pred-add :deep(input) {
  width: 100%;
}
.pred-board {
  margin: var(--sp-3) 0 0;
  padding: 0;
  list-style: none;
}
.pred-board-row {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  min-height: 36px;
  font-size: var(--fs-sm);
}
.pred-board-row + .pred-board-row {
  border-top: 1px solid var(--border-light);
}
.pred-board-row--you {
  font-weight: 700;
}
.pred-rank {
  width: 20px;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.pred-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pred-pts {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
</style>
