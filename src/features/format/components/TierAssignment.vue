<script setup lang="ts">
/** Which division each team starts in, with a step up or down per team. */
import TeamBadge from "@/features/teams/components/TeamBadge.vue"
import { useI18n } from "vue-i18n"
import { ArrowDown, ArrowUp } from "@lucide/vue"
import { AppIcon } from "@/shared/ui"
import type { Team } from "@/domain/types/team"

const props = defineProps<{
  /** Division by division, top first. */
  tiers: Team[][]
}>()

const emit = defineEmits<{ move: [teamId: string, tier: number] }>()

const { t } = useI18n()
</script>

<template>
  <div class="tiers">
    <div v-for="(teams, tier) in props.tiers" :key="tier" class="tier">
      <div class="tier-label">Division {{ tier + 1 }} ({{ teams.length }})</div>

      <div class="tier-chips">
        <div v-for="team in teams" :key="team.id" class="tier-chip">
          <TeamBadge :team="team" :size="12" class="tier-chip-name" />

          <div class="tier-move">
            <button
              v-if="tier > 0"
              type="button"
              class="tier-move-btn"
              :aria-label="`${t('common.moveUp')}: ${team.name}`"
              @click="emit('move', team.id, tier - 1)"
            >
              <AppIcon :icon="ArrowUp" size="xs" />
            </button>
            <button
              v-if="tier < props.tiers.length - 1"
              type="button"
              class="tier-move-btn"
              :aria-label="`${t('common.moveDown')}: ${team.name}`"
              @click="emit('move', team.id, tier + 1)"
            >
              <AppIcon :icon="ArrowDown" size="xs" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tiers {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  margin-top: var(--sp-3);
}
.tier {
  border: 1px solid var(--border-light);
  border-radius: var(--radius);
  overflow: hidden;
}
/* Same look as AppSectionHeader: the app's one small-caps section label. */
.tier-label {
  font-family: var(--font-ui);
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--text-muted);
  padding: var(--sp-1) var(--sp-3);
  background: var(--bg);
  border-bottom: 1px solid var(--border-light);
}
.tier-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-1);
  padding: var(--sp-2) var(--sp-3);
}
.tier-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-1);
  font-size: var(--fs-sm);
  padding: 3px 6px 3px 10px;
  border: 1px solid var(--border-light);
  background: var(--surface);
  border-radius: var(--radius-pill);
}
.tier-chip-name {
  max-width: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tier-move {
  display: inline-flex;
  gap: 2px;
  margin-inline-start: 2px;
}
/* An 18px row was not tappable; 24px is the floor for a painted tap target. */
.tier-move-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 24px;
  padding: 0;
  border-color: transparent;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  border-radius: var(--radius);
}
.tier-move-btn:hover {
  color: var(--accent);
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 8%, var(--surface));
}
</style>
