<script setup lang="ts">
/** The award rows: icon, award, winner (a team, or a player and his team) and the figure. */
import type { Team } from "@/modules/teams/types"
import { AppIcon } from "@/components/ui"
import { TeamBadge } from "@/modules/teams/components"
import type { AwardRow } from "@/modules/tournament/composables/useTournamentAwards"

defineProps<{ rows: AwardRow[]; teams: Team[]; large?: boolean }>()
</script>

<template>
  <ul class="al" :class="{ 'al--large': large }">
    <li v-for="row in rows" :key="row.key" class="al-row" :class="`al-row--${row.key}`">
      <span class="al-icon">
        <AppIcon :icon="row.icon" :size="large ? 'xl' : 'md'" />
      </span>
      <span class="al-body">
        <span class="al-label">{{ row.label }}</span>
        <span class="al-winner">
          <bdi v-if="row.playerName" class="al-player">{{ row.playerName }}</bdi>
          <TeamBadge
            :team-id="row.teamId"
            :teams="teams"
            :size="large ? 32 : 16"
            :class="{ 'al-team--sub': row.playerName }"
          />
        </span>
      </span>
      <bdi class="al-detail">{{ row.detail }}</bdi>
    </li>
  </ul>
</template>

<style scoped>
.al {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}
.al-row {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  padding: var(--sp-2) 0;
  border-top: 1px solid var(--border-light);
}
.al-row:first-child {
  border-top: none;
}
.al-icon {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--accent-subtle);
  color: var(--accent);
}
.al-row--champion .al-icon {
  background: var(--gold-faint);
  color: var(--gold-text);
}
.al-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.al-label {
  font-size: var(--fs-xs);
  color: var(--text-muted);
}
.al-winner {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-2);
  min-width: 0;
  font-weight: 600;
}
.al-team--sub {
  font-weight: 400;
  color: var(--text-muted);
  font-size: var(--fs-sm);
}
.al-detail {
  flex-shrink: 0;
  font-size: var(--fs-sm);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
  text-align: end;
}

/* The share image: fixed pixels. */
.al--large .al-row {
  gap: 24px;
  padding: 20px 0;
}
.al--large .al-icon {
  width: 72px;
  height: 72px;
}
.al--large .al-icon :deep(svg) {
  width: 40px;
  height: 40px;
}
.al--large .al-label {
  font-size: 24px;
}
.al--large .al-winner {
  gap: 16px;
  font-size: 34px;
}
.al--large .al-team--sub {
  font-size: 26px;
}
.al--large .al-detail {
  font-size: 26px;
}
</style>
