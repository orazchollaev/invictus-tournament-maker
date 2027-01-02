<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from "vue"
import { useI18n } from "vue-i18n"
import type { Tournament } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import BracketDoubleSide from "./BracketDoubleSide.vue"
import BracketClassic from "./BracketClassic.vue"
import BracketDoubleElim from "./BracketDoubleElim.vue"
import BracketFullscreenModal from "./BracketFullscreenModal.vue"
import BracketZoomControls from "./BracketZoomControls.vue"
import BracketZoomHint from "./BracketZoomHint.vue"
import { AppButton, AppIcon } from "@/shared/ui"
import { useSettingsStore } from "@/data/settings/store"
import { useBracketActions } from "../composables/useBracketActions"
import { useBracketExport, canNativeShare } from "../composables/useBracketExport"
import { useBracketViewport } from "../composables/useBracketViewport"
import { useBracketZoomHint } from "../composables/useBracketZoomHint"
import { provideBracketTeams } from "../composables/useBracketTeams"
import { provideBracketLock } from "../composables/useBracketLock"
import { teamColorVars } from "@/shared/constants/tournamentColors"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import { Download, Maximize2, Shuffle, Share2, Trophy } from "@lucide/vue"

const props = defineProps<{
  tournament: Tournament
  teams: Team[]
  title?: string
  /**
   * Set when this bracket is a phase of a custom tournament. It only changes
   * where results are written back to — everything rendered below already
   * comes from `tournament`, which the detail page hands a phase-scoped view.
   */
  phaseId?: string
  /**
   * Always the classic layout. For a custom play-off phase: the double-sided
   * view mirrors two halves into a final and a champion, which a play-off —
   * a bracket cut short, whose survivors move on — does not have.
   */
  classicOnly?: boolean
}>()

const { t } = useI18n()
const settings = useSettingsStore()

// One team lookup for every card and connector, inline and full view alike.
provideBracketTeams(() => props.teams)
// A play-off phase whose survivors are already in the next phase.
provideBracketLock(() => props.tournament.format === "bracket" && !!props.tournament.groupsDone)

const bracketActions = useBracketActions(
  () => props.tournament.id,
  () => props.phaseId
)

const isMobileViewport = typeof window !== "undefined" && window.innerWidth <= 640

const activeBracket = computed(() => {
  // The losers bracket has no mirror image, so the double-sided layout is out.
  if (props.tournament.doubleElim) return BracketDoubleElim
  if (props.classicOnly) return BracketClassic
  const style = settings.bracketStyle
  if (style === "double-sided") return BracketDoubleSide
  if (style === "classic") return BracketClassic
  if (isMobileViewport) return BracketClassic
  const knockoutTeams = (props.tournament.rounds[0]?.matches.length ?? 0) * 2
  return knockoutTeams >= 17 ? BracketDoubleSide : BracketClassic
})

/** The double-sided layout crowns its champion inside the bracket. */
const champion = computed(() =>
  activeBracket.value === BracketDoubleSide
    ? undefined
    : props.teams.find((team) => team.id === props.tournament.winnerId)
)

const zoomHint = useBracketZoomHint()

const showFullBracket = ref(false)

// The viewport is sized off the screen now, so a rotation changes how much
// room the bracket has and the old fit no longer matches it.
function refit() {
  nextTick(fitInitial)
}

/**
 * The bracket itself mounts a card, badges and connectors per match — for a big
 * tournament that is enough work to drop frames if it lands while the tab is
 * still sliding in. The panel shows a light placeholder for the slide, then mounts
 * the bracket in an idle slot and fits it.
 */
const SLIDE_MS = 320
const ready = ref(false)
let mountTimer = 0
let mountIdle = 0

function mountBracket() {
  ready.value = true
  nextTick(fitInitial)
}

onMounted(() => {
  mountTimer = window.setTimeout(() => {
    if (typeof requestIdleCallback === "function")
      mountIdle = requestIdleCallback(mountBracket, { timeout: 400 })
    else mountBracket()
  }, SLIDE_MS)
  window.addEventListener("resize", refit)
})
onUnmounted(() => {
  clearTimeout(mountTimer)
  if (mountIdle && typeof cancelIdleCallback === "function") cancelIdleCallback(mountIdle)
  window.removeEventListener("resize", refit)
})

const {
  wrapperRef,
  innerRef,
  zoom,
  isDragging,
  isZooming,
  transform,
  layerStyle,
  onMouseDown,
  onWheel,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  zoomIn,
  zoomOut,
  fitScreen,
  fitInitial,
  reset,
  snapshot,
} = useBracketViewport({
  forceWillChange: () => settings.bracketQuality === "low",
})

const { isExporting, exportPng } = useBracketExport({
  root: innerRef,
  filename: () => `${props.tournament.name}-S${props.tournament.season}.png`,
  title: () => props.tournament.name,
  freezeView: () => {
    const restore = snapshot()
    reset()
    return restore
  },
})
</script>

<template>
  <div class="bracket-panel">
    <div v-if="champion" class="bracket-champion" :style="teamColorVars(champion)">
      <TeamCrest :team="champion" :size="40" />
      <span class="bracket-champion-name">
        <small>{{ t("tournament.champion") }}</small>
        <strong>{{ champion.name }}</strong>
      </span>
      <Trophy :size="28" aria-hidden="true" />
    </div>
    <div class="bracket-header">
      <span
        v-if="tournament.redrawRounds && !tournament.doubleElim"
        class="bracket-redraw"
        :title="t('redraw.hint')"
      >
        <AppIcon :icon="Shuffle" size="sm" />
        {{ t("redraw.badge") }}
      </span>
      <div class="bracket-header-right">
        <AppButton variant="outlined" size="xs" :disabled="isExporting" @click="exportPng">
          <AppIcon :icon="canNativeShare ? Share2 : Download" size="sm" />
          <span class="btn-label">
            {{ isExporting ? "…" : canNativeShare ? t("common.share") : t("common.export") }}
          </span>
        </AppButton>

        <BracketZoomControls :zoom="zoom" @zoom-in="zoomIn" @zoom-out="zoomOut" @fit="fitScreen" />

        <AppButton variant="outlined" size="xs" @click="showFullBracket = true">
          <AppIcon :icon="Maximize2" size="sm" />
          <span class="btn-label">{{ t("teamSelector.fullView") }}</span>
        </AppButton>
      </div>
    </div>

    <div class="bracket-body">
      <div
        :ref="(el) => (wrapperRef = el as HTMLElement | null)"
        class="bracket-viewport bracket-wrapper no-swipe"
        :class="{ dragging: isDragging }"
        @mousedown="onMouseDown"
        @wheel.prevent="onWheel"
        @touchstart.passive="
          (e) => {
            zoomHint.dismiss()
            onTouchStart(e)
          }
        "
        @touchmove.prevent="onTouchMove"
        @touchend="onTouchEnd"
      >
        <div
          :ref="(el) => (innerRef = el as HTMLElement | null)"
          class="bracket-pan-layer"
          :class="{ zooming: isZooming, dragging: isDragging }"
          :style="{ transform, ...layerStyle }"
        >
          <component
            :is="activeBracket"
            v-if="ready"
            :tournament="tournament"
            :teams="teams"
            :is-exporting="isExporting"
            v-bind="bracketActions"
          />
          <div v-else class="bracket-placeholder" aria-hidden="true" />
        </div>

        <BracketZoomHint :show="zoomHint.show.value" @dismiss="zoomHint.dismiss" />
      </div>
    </div>
  </div>

  <BracketFullscreenModal
    v-model:open="showFullBracket"
    :title="`${tournament.name} · ${t('tournament.phases.kinds.knockout')}`"
  >
    <component
      :is="activeBracket"
      :tournament="tournament"
      :teams="teams"
      v-bind="bracketActions"
    />
  </BracketFullscreenModal>
</template>

<style scoped src="./bracket-viewport.css"></style>

<style scoped>
/* The tab panel hands down a fixed height; the viewport takes whatever the
   header and the sim toolbar leave, so the bracket sits centred in it. */
.bracket-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100%;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  background: var(--surface);
  overflow: hidden;
}
.bracket-champion {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--sp-3);
  margin: var(--sp-2) var(--sp-2) 0;
  padding: var(--sp-2) var(--sp-4);
  border-radius: var(--radius);
  --crest-ring: var(--t-ink);
  background: var(--t-color);
  /* A white champion's strip would melt into the panel. */
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text) 10%, transparent);
  color: var(--t-ink);
}
.bracket-champion-name {
  display: grid;
  flex: 1;
  min-width: 0;
}
.bracket-champion strong {
  overflow: hidden;
  font-size: var(--fs-lg);
  letter-spacing: -0.02em;
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bracket-header {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: var(--sp-2) var(--sp-2) 0;
}

.bracket-redraw {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-1);
  margin-inline-end: auto;
  font-size: var(--fs-xs);
  color: var(--text-muted);
}

.bracket-header-right {
  display: flex;
  align-items: center;
  gap: var(--sp-1);
}

.bracket-body {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  padding: var(--sp-2) 0;
}

.bracket-header,
.bracket-body > :not(.bracket-wrapper) {
  flex-shrink: 0;
}

.bracket-wrapper {
  flex: 1;
  min-height: 0;
}

/* Stands in for the bracket while the tab slides in; a few cheap boxes, not 100 cards. */
.bracket-placeholder {
  width: 220px;
  height: 120px;
  border-radius: var(--radius-lg);
  background: var(--fill-1);
  opacity: 0.6;
}

@media (max-width: 600px) {
  :deep(.zoom-controls),
  .btn-label {
    display: none;
  }
}
</style>
