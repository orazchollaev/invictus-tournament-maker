<script setup lang="ts">
/** One half of the comparison's top: the team in its colour, or an empty side to fill. */
import { Plus } from "@lucide/vue"
import { useI18n } from "vue-i18n"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import { AppIcon } from "@/shared/ui"
import { teamColorVars } from "@/shared/constants/tournamentColors"
import type { Team } from "@/domain/types/team"

defineProps<{ team: Team | undefined; power: number }>()

const { t } = useI18n()
</script>

<template>
  <button
    type="button"
    class="side"
    :class="{ 'side--empty': !team }"
    :style="team && teamColorVars(team)"
  >
    <template v-if="team">
      <TeamCrest :team="team" :size="60" />
      <span class="name">{{ team.name }}</span>
      <strong>{{ power }}</strong>
    </template>
    <template v-else>
      <AppIcon :icon="Plus" size="xl" />
      {{ t("teams.compare.pickTeam") }}
    </template>
  </button>
</template>

<style scoped>
.side,
.side:hover {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--sp-2);
  min-width: 0;
  min-height: 224px;
  padding: 56px var(--sp-4) var(--sp-4);
  border: 0;
  border-radius: 0;
  background: var(--t-color, var(--fill-2));
  box-shadow: none;
  color: var(--t-ink, var(--text));
  font-size: var(--fs-base);
  text-align: center;
}
/* Two teams in the same colour still read as two sides. */
.side + .side {
  border-inline-start: 1px solid color-mix(in srgb, var(--t-ink, var(--text)) 30%, transparent);
}
.side:active:not(:disabled) {
  transform: none;
  opacity: 0.85;
}
.side:focus-visible {
  outline: 3px solid currentColor;
  outline-offset: -5px;
}
.name {
  display: -webkit-box;
  max-width: 100%;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow-wrap: anywhere;
  font-size: var(--fs-lg);
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.15;
}
.side strong {
  font-size: 38px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.04em;
  line-height: 1;
}
</style>
