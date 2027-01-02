<script setup lang="ts">
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { Check } from "@lucide/vue"
import { AppIcon } from "@/shared/ui"
import { useEngineLabels } from "@/shared/composables/useEngineLabels"
import type { Team } from "@/domain/types/team"
import type { CeremonyKind, DrawStep } from "@/domain"
import type { CeremonySpeed } from "../composables/useDrawCeremony"
import { useTeamLookup } from "@/features/teams/composables/useTeamLookup"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import TeamBadge from "@/features/teams/components/TeamBadge.vue"

const props = defineProps<{
  revealed: DrawStep[]
  current: DrawStep | null
  sequence: DrawStep[]
  teams: Team[]
  speed: CeremonySpeed
  kind: CeremonyKind
  /** Skipped draw: reveal everything at once without per-slot animations. */
  instant?: boolean
}>()

const { t } = useI18n()
const { engineLabel } = useEngineLabels()
const { teamById } = useTeamLookup(() => props.teams)

const leaveMs = computed(() => (props.speed === "fast" ? 90 : 240))

// Pot index → a fixed accent from the theme's existing multi-hue tokens, so a
// team's origin pot stays visible on the board without inventing new colors.
const POT_PALETTE = [
  "var(--accent)",
  "var(--accent-2)",
  "var(--pos-2)",
  "var(--pos-3)",
  "var(--gold-text)",
]
function potColor(idx: number) {
  return POT_PALETTE[idx % POT_PALETTE.length]
}

// Group/bracket board: one entry per distinct targetLabel ("Group A",
// "Match 3", "BYE 1", …), holding every step that lands there in draw order.
const slots = computed(() => {
  const order: string[] = []
  const map = new Map<string, DrawStep[]>()
  for (const step of props.sequence) {
    if (!map.has(step.targetLabel)) {
      map.set(step.targetLabel, [])
      order.push(step.targetLabel)
    }
    map.get(step.targetLabel)!.push(step)
  }
  return order.map((label) => ({ label, steps: map.get(label)! }))
})

// Swiss board: one panel per team holding the opponents it drew. Grouping by
// targetLabel would collapse the whole field into a single panel, since every
// Swiss step shares the same label.
const swissSlots = computed(() =>
  props.sequence.map((step) => ({
    step,
    team: teamById(step.teamId),
    opponentIds: step.opponentIds ?? [],
  }))
)

const revealedIds = computed(() => new Set(props.revealed.map((r) => r.teamId)))
function isRevealed(step: DrawStep) {
  return revealedIds.value.has(step.teamId)
}

/** A bye's own number says nothing, so they all read the same. */
function slotLabel(label: string) {
  return label.startsWith("BYE") ? t("manualDraw.bye") : engineLabel(label)
}

/** A team taken out of the field mid-draw still needs something to show. */
const crestOf = (id: string) => teamById(id) ?? { name: "?", color: "" }

const done = computed(
  () => props.sequence.length > 0 && props.revealed.length === props.sequence.length
)
const progress = computed(() =>
  props.sequence.length ? (props.revealed.length / props.sequence.length) * 100 : 0
)
</script>

<template>
  <div class="ds-wrap">
    <div class="ds-pin">
      <div class="ds-stage">
        <span class="ds-count">{{ revealed.length }} / {{ sequence.length }}</span>
        <Transition
          name="ds-capsule"
          appear
          :css="!instant"
          :duration="{ enter: 760, leave: leaveMs }"
        >
          <div
            v-if="current"
            :key="current.teamId"
            class="ds-capsule"
            :style="{ '--ds-leave-dur': `${leaveMs}ms` }"
          >
            <div class="ds-paper">
              <TeamCrest :team="crestOf(current.teamId)" :size="48" />
              <strong>{{ crestOf(current.teamId).name }}</strong>
            </div>
            <div v-if="kind === 'swiss'" class="ds-opponents">
              <span v-for="oid in current.opponentIds ?? []" :key="oid">
                {{ crestOf(oid).name }}
              </span>
            </div>
            <div v-else class="ds-target">{{ slotLabel(current.targetLabel) }}</div>
          </div>
          <AppIcon v-else-if="done" key="done" :icon="Check" size="xl" class="ds-capsule ds-done" />
        </Transition>
        <div class="ds-track"><span :style="{ width: `${progress}%` }" /></div>
      </div>
    </div>

    <!-- Swiss: team → drawn opponents -->
    <div v-if="kind === 'swiss'" class="ds-board">
      <div
        v-for="slot in swissSlots"
        :key="slot.step.teamId"
        class="ds-slot"
        :class="{ 'ds-slot--now': slot.step.teamId === current?.teamId }"
      >
        <div class="ds-slot-label ds-slot-label--team">
          <TeamBadge :team="slot.team" :size="18" />
        </div>
        <div class="ds-slot-rows">
          <div v-for="(oid, i) in slot.opponentIds" :key="i" class="ds-row">
            <Transition name="ds-pop" :css="!instant">
              <span v-if="isRevealed(slot.step)" class="ds-team">
                <TeamBadge :team="teamById(oid)" :size="18" />
              </span>
              <span v-else class="ds-row-empty" />
            </Transition>
          </div>
        </div>
      </div>
    </div>

    <!-- A card per group, match or bye; a group's rows are marked with the team's pot. -->
    <div v-else class="ds-board">
      <div
        v-for="slot in slots"
        :key="slot.label"
        class="ds-slot"
        :class="{ 'ds-slot--now': slot.label === current?.targetLabel }"
      >
        <div class="ds-slot-label">{{ slotLabel(slot.label) }}</div>
        <div class="ds-slot-rows">
          <div v-for="(step, i) in slot.steps" :key="i" class="ds-row">
            <Transition name="ds-pop" :css="!instant">
              <span v-if="isRevealed(step)" class="ds-team">
                <TeamBadge :team="teamById(step.teamId)" :size="18" />
                <span
                  v-if="kind === 'group'"
                  class="ds-pot-dot"
                  :style="{ background: potColor(step.potIdx) }"
                />
              </span>
              <span v-else class="ds-row-empty" />
            </Transition>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ds-wrap {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}

/* ── Stage ── */
/* Stays put while the board scrolls under it, so no reveal is missed. */
.ds-pin {
  position: sticky;
  top: 0;
  z-index: 2;
  margin-top: calc(-1 * var(--sp-3));
  padding-top: var(--sp-3);
  background: var(--bg);
}
.ds-stage {
  position: relative;
  display: grid;
  place-items: center;
  height: 190px;
  overflow: hidden;
  border-radius: var(--radius-lg);
  background: var(--t-color, var(--accent));
  color: var(--t-ink, var(--on-accent));
  perspective: 900px;
}
.ds-count {
  position: absolute;
  top: var(--sp-3);
  inset-inline-end: var(--sp-4);
  font-size: var(--fs-sm);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.ds-track {
  position: absolute;
  inset: auto 0 0;
  height: 6px;
  background: color-mix(in srgb, currentColor 22%, transparent);
}
.ds-track span {
  display: block;
  height: 100%;
  background: var(--t-accent, currentColor);
  transition: width var(--dur-slow) var(--ease);
}
.ds-capsule {
  grid-area: 1 / 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-3);
  max-width: calc(100% - 2 * var(--sp-4));
}
/* An icon's own sizes stop at 24px. */
.ds-done {
  width: 64px;
  height: 64px;
}
/* The slip drawn from the pot: white card stock in light and dark alike, so
   its colours come from tokens that do not follow the theme. */
.ds-paper {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  max-width: 100%;
  padding: var(--sp-3) var(--sp-5) var(--sp-3) var(--sp-3);
  border-radius: var(--radius-pill);
  background: var(--paper-face);
  color: var(--paper-text);
  transform-origin: top center;
}
.ds-paper strong {
  overflow: hidden;
  font-size: var(--fs-xl);
  letter-spacing: -0.02em;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ds-target {
  font-size: var(--fs-lg);
  font-weight: 700;
}
.ds-opponents {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--sp-1) var(--sp-3);
  max-width: 420px;
  font-size: var(--fs-sm);
  font-weight: 600;
}

/* The slip drops in edge-on and swings open, a little past flat. */
@keyframes ds-unfold {
  0% {
    opacity: 0;
    transform: translateY(-16px) rotateX(-88deg);
  }
  40% {
    opacity: 1;
    transform: rotateX(-88deg);
  }
  75% {
    transform: rotateX(12deg);
  }
  100% {
    transform: none;
  }
}
@keyframes ds-target-in {
  0%,
  60% {
    opacity: 0;
    transform: translateY(6px);
  }
  100% {
    opacity: 1;
    transform: none;
  }
}
.ds-capsule-enter-active .ds-paper {
  animation: ds-unfold 0.66s cubic-bezier(0.34, 1.1, 0.64, 1) both;
}
.ds-capsule-enter-active .ds-target,
.ds-capsule-enter-active .ds-opponents {
  animation: ds-target-in 0.76s var(--ease) both;
}
.ds-capsule-leave-active {
  transition:
    opacity var(--ds-leave-dur, 0.24s) ease,
    transform var(--ds-leave-dur, 0.24s) ease;
}
.ds-capsule-leave-to {
  opacity: 0;
  transform: translateY(12px) scale(0.9);
}

/* ── Board ── */
.ds-board {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: var(--sp-2);
  align-content: start;
}
.ds-slot {
  min-width: 0;
  padding: var(--sp-3);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  background: var(--surface);
}
/* Where the team on the stage is going. */
.ds-slot--now {
  border-color: var(--t-color, var(--accent));
  box-shadow: inset 0 0 0 1px var(--t-color, var(--accent));
}
.ds-slot-label {
  margin-bottom: var(--sp-2);
  color: var(--text-muted);
  font-size: var(--fs-sm);
  font-weight: 600;
}
.ds-slot-label--team {
  color: var(--text);
}
.ds-slot-rows {
  display: grid;
  gap: var(--sp-1);
}
.ds-row {
  position: relative;
  height: 32px;
}
.ds-row-empty {
  display: block;
  height: 100%;
  border-radius: var(--radius-sm);
  background: var(--fill-1);
}
.ds-team {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  font-size: var(--fs-base);
  font-weight: 600;
}
.ds-team > :first-child {
  flex: 1;
  min-width: 0;
}
.ds-pot-dot {
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

/* A team lands in a slot that already has its size: nothing around it moves. */
.ds-pop-enter-active {
  transition:
    opacity 0.3s ease,
    transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}
.ds-pop-enter-from {
  opacity: 0;
  transform: translateY(-7px) scale(0.92);
}

@media (max-width: 600px) {
  .ds-stage {
    height: 160px;
  }
  .ds-board {
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  }
  .ds-slot {
    padding: var(--sp-2);
  }
}
@media (prefers-reduced-motion: reduce) {
  .ds-capsule-enter-active .ds-paper,
  .ds-capsule-enter-active .ds-target,
  .ds-capsule-enter-active .ds-opponents {
    animation: none;
  }
  .ds-pop-enter-active,
  .ds-track span {
    transition: none;
  }
}
</style>
