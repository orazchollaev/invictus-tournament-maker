<script setup lang="ts">
/**
 * The Team of the Tournament on a small pitch, attack at the top. Each player
 * is a dot in his club's colour with his rating, his name under it. `large`
 * draws it at the share image's fixed pixel sizes.
 */
import { computed } from "vue"
import type { PlayerPosition } from "@/modules/players/types"
import type { Team } from "@/modules/teams/types"
import type { PitchSlot } from "@/modules/tournament/composables/useTournamentAwards"

const props = defineProps<{ slots: PitchSlot[]; teams: Team[]; large?: boolean }>()

const ROWS: PlayerPosition[] = ["FWD", "MID", "DEF", "GK"]

const rows = computed(() =>
  ROWS.map((position) => props.slots.filter((s) => s.position === position)).filter((r) => r.length)
)

function colorOf(teamId: string): string {
  return props.teams.find((tm) => tm.id === teamId)?.color ?? "var(--accent)"
}

/** Surname only — a full name wraps at this width. */
function shortName(name: string): string {
  return name.trim().split(/\s+/).pop() ?? name
}
</script>

<template>
  <div class="ap" :class="{ 'ap--large': large }">
    <div class="ap-halfway" aria-hidden="true" />
    <div class="ap-circle" aria-hidden="true" />
    <div class="ap-box" aria-hidden="true" />
    <div v-for="(row, i) in rows" :key="i" class="ap-row">
      <div v-for="slot in row" :key="slot.name + slot.teamId" class="ap-player">
        <span class="ap-dot" :style="{ background: colorOf(slot.teamId) }">
          {{ slot.rating.toFixed(1) }}
        </span>
        <bdi class="ap-name">{{ shortName(slot.name) }}</bdi>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ap {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  gap: var(--sp-2);
  padding: var(--sp-3) var(--sp-2);
  border-radius: var(--radius-lg);
  background: color-mix(in srgb, var(--success) 22%, var(--surface));
  overflow: hidden;
  min-height: 300px;
}
.ap-halfway {
  position: absolute;
  inset-inline: 0;
  top: 50%;
  border-top: 2px solid color-mix(in srgb, var(--text) 18%, transparent);
}
.ap-circle {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 72px;
  height: 72px;
  transform: translate(-50%, -50%);
  border: 2px solid color-mix(in srgb, var(--text) 18%, transparent);
  border-radius: 50%;
}
.ap-box {
  position: absolute;
  bottom: 0;
  left: 50%;
  width: 46%;
  height: 16%;
  transform: translateX(-50%);
  border: 2px solid color-mix(in srgb, var(--text) 18%, transparent);
  border-bottom: none;
}
.ap-row {
  position: relative;
  display: flex;
  justify-content: space-evenly;
}
.ap-player {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  min-width: 0;
  width: 25%;
}
.ap-dot {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 2px solid var(--surface);
  color: var(--on-accent);
  font-size: var(--fs-xs);
  font-weight: 700;
  text-shadow: 0 1px 2px var(--scrim);
}
.ap-name {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--text);
}

/* The share image: fixed pixels, not type-scale tokens. */
.ap--large {
  min-height: 720px;
  padding: 32px 16px;
  border-radius: 24px;
}
.ap--large .ap-circle {
  width: 160px;
  height: 160px;
}
.ap--large .ap-dot {
  width: 84px;
  height: 84px;
  border-width: 4px;
  font-size: 26px;
}
.ap--large .ap-name {
  font-size: 26px;
}
</style>
