<script setup lang="ts">
/**
 * Says why a phase's results cannot be edited any more, and offers the way
 * back in. Shown only once a later phase has been drawn from them.
 */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppButton } from "@/components/ui"
import { showConfirm } from "@/composables/useDialog"
import { isPhaseLocked, startedDownstream } from "@/engine"
import { useTournamentStore } from "@/modules/tournament/store"
import type { Tournament } from "@/modules/tournament/types"

const props = defineProps<{ tournament: Tournament; phaseId: string }>()

const { t } = useI18n()
const store = useTournamentStore()

const locked = computed(() => isPhaseLocked(props.tournament, props.phaseId))

async function reopen() {
  const phases = startedDownstream(props.tournament, props.phaseId)
    .map((p) => p.name)
    .join(", ")
  const ok = await showConfirm(t("tournament.phases.locked.confirm", { phases }), {
    confirmLabel: t("tournament.phases.locked.edit"),
    dangerous: true,
  })
  if (ok) store.reopenPhase(props.tournament.id, props.phaseId)
}
</script>

<template>
  <div v-if="locked" class="phase-lock">
    <span>{{ t("tournament.phases.locked.note") }}</span>
    <!-- A managed season cannot be wound back: the manager's own matches are in it. -->
    <AppButton v-if="!tournament.manager" size="xs" @click="reopen">
      {{ t("tournament.phases.locked.edit") }}
    </AppButton>
  </div>
</template>

<style scoped>
.phase-lock {
  margin-bottom: var(--sp-2);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-2);
  font-size: var(--fs-xs);
  color: var(--text-muted);
}
</style>
