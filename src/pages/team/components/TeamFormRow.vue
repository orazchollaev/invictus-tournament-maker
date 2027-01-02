<script setup lang="ts">
/** The latest results, as coloured score tiles. */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppCard } from "@/shared/ui"
import FormBlocks from "@/features/teams/components/FormBlocks.vue"
import type { MatchRow } from "@/features/teams/composables/useTeamMatchHistory"

const props = defineProps<{
  form: MatchRow[]
  /** Five tiles share a phone's width, so a full name is cut to a few letters anyway. */
  getTeamAbbr: (id: string | null) => string
}>()

const { t } = useI18n()

const items = computed(() =>
  props.form.map((m) => ({
    outcome: m.outcome,
    score: `${m.goalsFor}–${m.goalsAgainst}`,
    pens: m.penGoalsFor === null ? "" : `(${m.penGoalsFor}–${m.penGoalsAgainst})`,
    opponent: props.getTeamAbbr(m.opponentId),
  }))
)
</script>

<template>
  <AppCard :title="t('teams.detail.recentForm')" padding="md">
    <template #actions>
      <span class="count">{{ t("teams.detail.last5") }}</span>
    </template>
    <FormBlocks :items="items" />
  </AppCard>
</template>

<style scoped>
.count {
  font-size: var(--fs-xs);
  font-weight: 400;
  color: var(--text-muted);
}
</style>
