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
import { AppButton, AppCard, AppField, AppIcon, AppLockedPanel } from "@/shared/ui"
import type { Team } from "@/domain/types/team"
import type { PredictionPicks, Tournament } from "@/domain/types/tournament"
import {
  decodePicks,
  encodePicks,
  hasPicks,
  hasPlayedMatch,
  predictionShape,
  scorePredictions,
} from "@/domain"
import { useTournamentStore } from "@/data/tournament/store"
import { showAlert } from "@/shared/composables/useDialog"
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
    <section class="pred-hero">
      <span class="pred-note">
        <AppIcon v-if="locked" :icon="Lock" size="md" />
        {{ locked ? t("predictions.locked") : t("predictions.intro") }}
      </span>
      <span class="pred-score">
        <strong>{{ score.total }}</strong>
        <span>{{ t("predictions.score") }} / {{ score.max }}</span>
      </span>
      <span v-if="score.started">
        {{
          t("predictions.breakdown", {
            tables: score.tables,
            reach: score.reach,
            champion: score.champion,
          })
        }}
      </span>
    </section>

    <AppLockedPanel v-if="locked && !hasPicks(picks)" :text="t('predictions.noPicks')" />
    <PredictionsPicks
      v-else
      :tournament="tournament"
      :shape="shape"
      :picks="picks"
      :teams="teams"
      :locked="locked"
      @update:picks="updatePicks"
    />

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
  gap: var(--sp-2);
}
.pred-hero {
  display: grid;
  gap: 14px;
  padding: var(--sp-4);
  border-radius: var(--radius-lg);
  background: var(--t-color);
  color: var(--t-ink);
  font-weight: 500;
}
.pred-note {
  display: flex;
  align-items: center;
  gap: var(--sp-1-5);
  font-weight: 600;
}
.pred-score {
  display: flex;
  align-items: end;
  gap: var(--sp-3);
}
.pred-score strong {
  color: var(--t-accent);
  font-size: 72px;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.05em;
  line-height: 0.9;
}
.pred-muted {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-muted);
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
  min-height: 52px;
  padding: 0 var(--sp-2);
}
.pred-board-row + .pred-board-row {
  border-top: 1px solid var(--border-light);
}
.pred-board-row--you {
  border-radius: 10px;
  background: color-mix(in srgb, var(--t-color) 12%, transparent);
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
  font-size: 17px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
</style>
