<script setup lang="ts">
/**
 * The match as it happens, rather than as a scoreline that was already
 * there. The narrative is generated before the first whistle and simply
 * played back, so nothing here can influence the result — closing the
 * window mid-match leaves the fixture exactly as unplayed as it was.
 */
import { computed, nextTick, onMounted, ref, watch } from "vue"
import { useI18n } from "vue-i18n"
import { Pause, Play, SkipForward } from "@lucide/vue"
import { AppButtonGroup, AppModal } from "@/components/ui"
import { TeamBadge } from "@/modules/teams/components"
import MatchTimeline from "./MatchTimeline.vue"
import MatchShootout from "./MatchShootout.vue"
import { formatMinute } from "./matchTime"
import { useLiveMatch, type LiveSpeed } from "@/modules/tournament/composables/useLiveMatch"
import { useSettingsStore } from "@/modules/settings/store"
import { useHaptic } from "@/composables/useHaptic"
import { REGULATION_MINUTES } from "@/engine"
import type { Team } from "@/modules/teams/types"
import type { MatchEvent, ShootoutKick } from "@/modules/tournament/types"

const props = defineProps<{
  homeTeam: Team | null | undefined
  awayTeam: Team | null | undefined
  events: MatchEvent[]
  shootout?: ShootoutKick[]
  hasExtraTime: boolean
  subtitle?: string
  /** A replay of a match already on record has nothing to hand back. */
  replay?: boolean
  /** Replaces "Use result" on the closing button, for callers with no score field to fill. */
  doneLabel?: string
}>()

const emit = defineEmits<{
  /** Done watching — the score should be carried into the modal below. */
  finish: []
  /** Abandoned. Nothing was decided here, so nothing is handed back. */
  cancel: []
}>()

const { t } = useI18n()
const settings = useSettingsStore()
const { success: hapticSuccess } = useHaptic()

const speed = computed({
  get: () => settings.liveMatchSpeed,
  set: (value: LiveSpeed) => (settings.liveMatchSpeed = value),
})

const live = useLiveMatch(
  { events: props.events, shootout: props.shootout, hasExtraTime: props.hasExtraTime },
  speed
)

const speedOptions = computed(() =>
  ([1, 2, 4, 10] as const).map((value) => ({
    value: String(value),
    label: t("liveMatch.speedOption", { value }),
  }))
)

function breakLabel(minute: number): string {
  return minute === REGULATION_MINUTES ? t("liveMatch.extraTime") : t("liveMatch.halfTime")
}

const clockLabel = computed(() => {
  if (live.stage.value === "kickoff") return t("liveMatch.kickOff")
  if (live.stage.value === "shootout") return t("liveMatch.penalties")
  if (live.stage.value === "break" && live.breakAt.value !== null) {
    return breakLabel(live.breakAt.value)
  }
  if (live.finished.value) return t("liveMatch.fullTime")
  return `${formatMinute(Math.floor(live.clock.value), props.hasExtraTime)}'`
})

const showShootout = computed(
  () => live.visibleKicks.value.length > 0 || live.stage.value === "shootout"
)

/* The timeline lists newest-first, so a fresh match event should keep the
   rail pinned to the top rather than following it off-screen. The
   shootout below it runs in the order kicks were taken, so a fresh kick
   needs the opposite: scroll down to keep it in view. */
const rail = ref<HTMLElement | null>(null)
watch(
  () => live.visibleEvents.value.length,
  async () => {
    await nextTick()
    rail.value?.scrollTo({ top: 0, behavior: "smooth" })
  }
)
watch(
  () => live.visibleKicks.value.length,
  async () => {
    await nextTick()
    rail.value?.scrollTo({ top: rail.value.scrollHeight, behavior: "smooth" })
  }
)

/* A goal you can feel. Bookings deliberately stay silent — a buzz for every
   yellow card would make the whole match vibrate. */
watch(
  () => live.score.value.home + live.score.value.away,
  (goals, previous) => {
    if (goals > previous) hapticSuccess()
  }
)

const modal = ref<InstanceType<typeof AppModal> | null>(null)
const closing = ref(false)

/**
 * The modal owns the exit animation, so the reason for closing is parked
 * here and read back when it reports.
 */
const handBack = ref(false)
function close(hb: boolean) {
  if (closing.value) return
  closing.value = true
  handBack.value = hb
  live.stop()
  modal.value?.close()
}

function onClosed() {
  // The header close button and Escape go straight to the modal, so the
  // ticker is stopped here rather than only in close().
  live.stop()
  if (handBack.value) emit("finish")
  else emit("cancel")
}

/** Skipping skips time, not the match — the result was decided before kick-off. */
function skip() {
  live.skip()
}

function done() {
  close(!props.replay)
}

onMounted(live.start)
</script>

<template>
  <AppModal ref="modal" :dismiss-on-outside-click="false" :z-index="1020" flush @close="onClosed">
    <template #title>
      <span class="lm-title">
        {{ replay ? t("liveMatch.replayTitle") : t("liveMatch.title") }}
        <span v-if="subtitle" class="lm-subtitle">{{ subtitle }}</span>
      </span>
    </template>

    <div class="lm-body">
      <div class="lm-scoreboard">
        <TeamBadge :team="homeTeam" :size="26" class="lm-team lm-team--home" />
        <div class="lm-score">
          <span class="lm-goals">{{ live.score.value.home }}</span>
          <span class="lm-dash">–</span>
          <span class="lm-goals">{{ live.score.value.away }}</span>
        </div>
        <TeamBadge :team="awayTeam" :size="26" class="lm-team" />
      </div>

      <div class="lm-clock-row">
        <span class="lm-clock" :class="{ 'lm-clock--live': !live.finished.value }">
          {{ clockLabel }}
        </span>
        <span v-if="live.inExtraTime.value && !live.finished.value" class="lm-tag">
          {{ t("liveMatch.extraTimeShort") }}
        </span>
        <span v-if="showShootout" class="lm-tag lm-tag--pens">
          {{ live.penScore.value.home }}–{{ live.penScore.value.away }}
        </span>
      </div>

      <div ref="rail" class="lm-rail">
        <MatchTimeline :events="live.visibleEvents.value" :has-extra-time="hasExtraTime" />

        <div v-if="showShootout" class="lm-pens">
          <span class="lm-pens-title">{{ t("liveMatch.penalties") }}</span>
          <MatchShootout
            :kicks="live.visibleKicks.value"
            :home-color="homeTeam?.color ?? 'var(--text-muted)'"
            :away-color="awayTeam?.color ?? 'var(--text-muted)'"
          />
        </div>
      </div>
    </div>

    <template #footer>
      <button
        v-if="!live.finished.value"
        class="lm-ghost"
        :aria-label="live.paused.value ? t('liveMatch.resume') : t('liveMatch.pause')"
        @click="live.toggle"
      >
        <component :is="live.paused.value ? Play : Pause" :size="14" />
      </button>
      <AppButtonGroup
        v-if="!live.finished.value"
        :model-value="String(speed)"
        :options="speedOptions"
        size="xs"
        @update:model-value="(v) => (speed = Number(v) as LiveSpeed)"
      />
      <div class="lm-spacer" />
      <button v-if="!live.finished.value" class="lm-ghost" @click="skip">
        <SkipForward :size="14" />
        <span>{{ t("liveMatch.skip") }}</span>
      </button>
      <button v-else class="primary" @click="done">
        {{ replay ? t("common.close") : (doneLabel ?? t("liveMatch.useResult")) }}
      </button>
    </template>
  </AppModal>
</template>

<style scoped>
@keyframes lm-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.45;
  }
}

.lm-title {
  font-family: var(--font-ui);
  font-size: var(--fs-xs);
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--accent);
  display: flex;
  align-items: baseline;
  gap: var(--sp-2);
}
.lm-subtitle {
  font-size: var(--fs-xs);
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--text-muted);
  text-transform: none;
}

/* Fills the drawer body's full height so the rail below is the only part
   that scrolls — the scoreboard and clock stay pinned above it. */
.lm-body {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.lm-scoreboard {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: var(--sp-2);
  padding: var(--sp-3) var(--sp-3) var(--sp-1);
}
.lm-team {
  min-width: 0;
  overflow: hidden;
}
.lm-team--home {
  flex-direction: row-reverse;
  text-align: end;
  justify-content: flex-start;
}

.lm-score {
  display: flex;
  align-items: baseline;
  gap: var(--sp-2);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}
.lm-goals {
  font-size: 1.75rem;
  font-weight: 700;
  line-height: 1;
}
.lm-dash {
  color: var(--text-muted);
}

.lm-clock-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--sp-2);
  padding-bottom: var(--sp-2);
  border-bottom: 1px solid var(--border-light);
}
.lm-clock {
  font-family: var(--font-mono);
  font-size: var(--fs-sm);
  font-variant-numeric: tabular-nums;
  color: var(--text-muted);
}
.lm-clock--live {
  color: var(--accent);
  animation: lm-pulse 1.6s ease-in-out infinite;
}
.lm-tag {
  padding: 1px var(--sp-2);
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-light);
  font-family: var(--font-mono);
  font-size: var(--fs-xs);
  color: var(--text-muted);
}
.lm-tag--pens {
  color: var(--accent-2);
  border-color: color-mix(in srgb, var(--accent-2) 40%, var(--border-light));
}

.lm-rail {
  flex: 1;
  min-height: 180px;
  overflow-y: auto;
  padding: var(--sp-2) var(--sp-3);
}

.lm-pens {
  margin-top: var(--sp-3);
  padding-top: var(--sp-3);
  border-top: 1px dashed var(--border);
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.lm-pens-title {
  font-family: var(--font-ui);
  font-size: var(--fs-xs);
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--accent-2);
}

.lm-spacer {
  flex: 1;
}
.lm-ghost {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-1);
  padding: var(--sp-2);
  border: 1px solid var(--border-light);
  border-radius: var(--radius);
  background: transparent;
  color: var(--text-muted);
  font-size: var(--fs-sm);
  cursor: pointer;
}
.lm-ghost:hover {
  color: var(--text);
  border-color: var(--border);
}

@media (max-width: 380px) {
  .lm-title {
    font-size: 10px;
    gap: var(--sp-1);
  }
  .lm-subtitle {
    font-size: 10px;
  }
  .lm-goals {
    font-size: 1.4rem;
  }
  .lm-clock {
    font-size: var(--fs-xs);
  }
  .lm-tag {
    font-size: 10px;
    padding: 1px var(--sp-1);
  }
  .lm-ghost {
    padding: var(--sp-1) var(--sp-2);
    font-size: var(--fs-xs);
  }
  .lm-pens-title {
    font-size: 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .lm-clock--live {
    animation: none;
  }
}
</style>
