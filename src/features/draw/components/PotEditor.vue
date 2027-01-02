<script setup lang="ts">
import { useI18n } from "vue-i18n"
import { useEngineLabels } from "@/shared/composables/useEngineLabels"
import { AppButton } from "@/shared/ui"
import { VueDraggable } from "vue-draggable-plus"
import type { Team } from "@/domain/types/team"
import type { Pot } from "@/domain"
import { useTeamLookup } from "@/features/teams/composables/useTeamLookup"
import TeamBadge from "@/features/teams/components/TeamBadge.vue"

const props = defineProps<{
  pots: Pot[]
  teams: Team[]
  errors: string[]
  readonly?: boolean
}>()

defineEmits<{ reset: [] }>()

const { t } = useI18n()
const { engineLabel } = useEngineLabels()
const { teamById } = useTeamLookup(() => props.teams)
</script>

<template>
  <div class="pe-wrap">
    <div class="pe-top">
      <p class="pe-hint">
        {{ t(readonly ? "drawCeremony.crossLocked" : "drawCeremony.potsHint") }}
      </p>
      <AppButton v-if="!readonly" variant="tonal" pill class="pe-reset" @click="$emit('reset')">
        {{ t("drawCeremony.resetPots") }}
      </AppButton>
    </div>

    <div v-if="errors.length" class="pe-errors">
      <span v-for="e in errors" :key="e">{{ t(`drawCeremony.errors.${e}`) }}</span>
    </div>

    <div class="pe-pots">
      <div v-for="(pot, i) in pots" :key="i" class="pe-pot">
        <div class="pe-pot-head">
          <span class="pe-pot-label">{{ engineLabel(pot.label) }}</span>
          <span class="pe-pot-count">{{ pot.teamIds.length }}</span>
        </div>
        <VueDraggable
          v-model="pot.teamIds"
          :group="{ name: 'pots' }"
          :animation="150"
          :delay="120"
          :delay-on-touch-only="true"
          :disabled="readonly"
          ghost-class="pe-ghost"
          class="pe-pot-list"
          :class="{ 'pe-pot-list--locked': readonly }"
        >
          <div v-for="id in pot.teamIds" :key="id" class="pe-team">
            <TeamBadge :team="teamById(id)" :size="18" class="pe-name" />
          </div>
        </VueDraggable>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pe-wrap {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.pe-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.pe-hint {
  font-size: var(--fs-sm);
  color: var(--text-muted);
  margin: 0;
}
.pe-reset {
  flex-shrink: 0;
}
.pe-errors {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: var(--fs-xs);
  color: var(--danger);
}
.pe-pots {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 8px;
}
.pe-pot {
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  background: var(--surface);
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.pe-pot-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--sp-3) var(--sp-3) var(--sp-2);
  color: var(--text-muted);
  font-size: var(--fs-sm);
  font-weight: 600;
}
.pe-pot-count {
  font-variant-numeric: tabular-nums;
}
.pe-pot-list {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  min-height: 48px;
  padding: 0 var(--sp-2) var(--sp-2);
}
.pe-team {
  display: flex;
  align-items: center;
  min-width: 0;
  min-height: 40px;
  padding: 0 var(--sp-3) 0 var(--sp-2);
  border-radius: var(--radius-pill);
  background: var(--fill-1);
  font-weight: 600;
  cursor: grab;
  touch-action: manipulation;
  user-select: none;
}
.pe-team:active {
  cursor: grabbing;
}
.pe-pot-list--locked .pe-team {
  cursor: default;
}
.pe-ghost {
  opacity: 0.45;
}
.pe-name {
  font-size: var(--fs-sm);
}

@media (max-width: 500px) {
  .pe-pots {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
