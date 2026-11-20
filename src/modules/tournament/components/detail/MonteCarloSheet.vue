<script setup lang="ts">
/**
 * Runs the 10,000× Monte Carlo prediction for a tournament and shows its
 * progress. Opened from the detail page's ⋯ menu. Once matches have been
 * played it first asks whether to run on from the current state or replay the
 * whole tournament; otherwise the run starts as soon as the sheet mounts. It
 * is cancelled if the sheet closes before it finishes.
 */
import { computed, onMounted, ref } from "vue"
import { useRouter } from "vue-router"
import { BarChart2, Play, RotateCcw } from "@lucide/vue"
import { useI18n } from "vue-i18n"
import { useTeamsStore } from "@/modules/teams/store"
import type { Tournament } from "@/modules/tournament/types"
import { useMonteCarlo } from "@/modules/tournament/composables/useMonteCarlo"
import { cacheSimResult } from "@/modules/tournament/utils/simulationCache"
import { playedMatches } from "@/engine"
import { AppButton, AppIcon, AppSheet } from "@/components/ui"
import { showInterstitialAd } from "@/lib/admob"
import { adConfig } from "@/lib/remoteConfig"

const props = defineProps<{ tournament: Tournament }>()
const emit = defineEmits<{ close: [] }>()

// AdMob unit "Simulation End Interstitial".
const SIMULATION_END_AD_UNIT_ID = "ca-app-pub-5867331300737777/2783871508"
const RUNS = 10_000

const { t } = useI18n()
const router = useRouter()
const teamsStore = useTeamsStore()
const { isRunning, progress, run, cancel } = useMonteCarlo()

const done = ref(false)

/** Worth asking only part-way through: before a ball is kicked both are the same run. */
const canChoose = computed(
  () => !props.tournament.winnerId && playedMatches(props.tournament).length > 0
)
const started = ref(false)

async function start(fromCurrent: boolean) {
  started.value = true
  const result = await run(props.tournament, teamsStore.teams, RUNS, fromCurrent)
  if (result) {
    cacheSimResult(props.tournament.id, props.tournament, result)
    done.value = true
  }
}

onMounted(() => {
  if (!canChoose.value) void start(false)
})

function close() {
  cancel()
  emit("close")
}

function viewResults() {
  emit("close")
  router.push(`/tournaments/${props.tournament.id}/simulation`)
  // A finished 10,000-run simulation is a natural break: best effort, never blocks.
  if (adConfig.ad_simulation_end) void showInterstitialAd(SIMULATION_END_AD_UNIT_ID)
}
</script>

<template>
  <AppSheet
    :title="t('tournament.settingsPage.simulation.title')"
    :dismiss-on-outside-click="!isRunning"
    width="380px"
    @close="close"
  >
    <div class="mc-body">
      <div v-if="!started" class="mc-choices">
        <p class="mc-text">{{ t("tournament.settingsPage.simulation.chooseStart") }}</p>
        <button type="button" class="mc-choice" @click="start(true)">
          <AppIcon :icon="Play" size="md" />
          <span class="mc-choice-text">
            <span class="mc-choice-label">
              {{ t("tournament.settingsPage.simulation.fromCurrent") }}
            </span>
            <span class="mc-choice-hint">
              {{ t("tournament.settingsPage.simulation.fromCurrentHint") }}
            </span>
          </span>
        </button>
        <button type="button" class="mc-choice" @click="start(false)">
          <AppIcon :icon="RotateCcw" size="md" />
          <span class="mc-choice-text">
            <span class="mc-choice-label">
              {{ t("tournament.settingsPage.simulation.fromScratch") }}
            </span>
            <span class="mc-choice-hint">
              {{ t("tournament.settingsPage.simulation.fromScratchHint") }}
            </span>
          </span>
        </button>
      </div>
      <template v-else-if="!done">
        <p class="mc-text">
          {{ t("tournament.settingsPage.simulation.simulating", { name: tournament.name }) }}
        </p>
        <div class="mc-track">
          <div class="mc-fill" :style="{ width: progress + '%' }" />
        </div>
        <div class="mc-percent">{{ progress }}%</div>
      </template>
      <p v-else class="mc-text mc-text--done">
        {{ t("tournament.settingsPage.simulation.done") }}
      </p>
    </div>

    <template #footer>
      <div class="mc-footer">
        <AppButton v-if="!done" @click="close">{{ t("common.cancel") }}</AppButton>
        <template v-else>
          <AppButton @click="close">{{ t("common.close") }}</AppButton>
          <AppButton variant="filled" @click="viewResults">
            <AppIcon :icon="BarChart2" size="sm" />
            {{ t("tournament.settingsPage.simulation.viewResults") }}
          </AppButton>
        </template>
      </div>
    </template>
  </AppSheet>
</template>

<style scoped>
.mc-body {
  padding: var(--sp-4);
}

.mc-choices {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.mc-choices .mc-text {
  margin-bottom: var(--sp-2);
}
.mc-choice {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  width: 100%;
  padding: var(--sp-3);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface-2);
  color: var(--text);
  font: inherit;
  text-align: start;
  cursor: pointer;
  transition: border-color var(--dur-fast) var(--ease);
}
.mc-choice:hover,
.mc-choice:focus-visible {
  border-color: var(--accent);
}
.mc-choice :deep(.icon) {
  color: var(--accent);
  flex-shrink: 0;
}
.mc-choice-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.mc-choice-label {
  font-weight: 600;
  font-size: var(--fs-sm);
}
.mc-choice-hint {
  font-size: var(--fs-xs);
  color: var(--text-muted);
}

.mc-text {
  margin: 0 0 var(--sp-4);
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
.mc-text--done {
  margin: 0;
  font-size: var(--fs-base);
  font-weight: 500;
  color: var(--text);
}

.mc-track {
  width: 100%;
  height: 8px;
  margin-bottom: var(--sp-2);
  overflow: hidden;
  border-radius: var(--radius-pill);
  background: var(--fill-1);
}
.mc-fill {
  height: 100%;
  border-radius: var(--radius-pill);
  background: var(--accent);
  transition: width var(--dur-fast) var(--ease);
}

.mc-percent {
  font-size: var(--fs-sm);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--accent);
  text-align: end;
}

.mc-footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--sp-2);
  padding: var(--sp-3) var(--sp-4) var(--sp-4);
}

@media (prefers-reduced-motion: reduce) {
  .mc-fill {
    transition: none;
  }
}
</style>
