<script setup lang="ts">
/** The latest results, each a tile in the colour of its outcome: the score over the opponent. */
import { useI18n } from "vue-i18n"
import { AppCard } from "@/shared/ui"
import type { MatchRow } from "@/features/teams/composables/useTeamMatchHistory"

defineProps<{
  form: MatchRow[]
  getTeamName: (id: string | null) => string
}>()

const { t } = useI18n()

function pens(m: MatchRow) {
  return m.penGoalsFor === null ? "" : `(${m.penGoalsFor}–${m.penGoalsAgainst})`
}
</script>

<template>
  <AppCard :title="t('teams.detail.recentForm')" padding="md">
    <template #actions>
      <span class="count">{{ t("teams.detail.last5") }}</span>
    </template>

    <ul class="form">
      <li
        v-for="(m, i) in form"
        :key="i"
        :class="m.outcome.toLowerCase()"
        :title="`${getTeamName(m.opponentId)} ${m.goalsFor}–${m.goalsAgainst} ${pens(m)}`"
      >
        <bdi>{{ m.goalsFor }}–{{ m.goalsAgainst }}</bdi>
        <small v-if="pens(m)">
          <bdi>{{ pens(m) }}</bdi>
        </small>
        <small class="opponent">{{ getTeamName(m.opponentId) }}</small>
      </li>
    </ul>
  </AppCard>
</template>

<style scoped>
.count {
  font-size: var(--fs-xs);
  font-weight: 400;
  color: var(--text-muted);
}
.form {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: var(--sp-1-5);
  margin: 0;
  padding: 0;
  list-style: none;
}
/* Mixed towards the text colour, so the light theme's white and the dark one's black both read. */
.form li {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 0;
  padding: var(--sp-2) 2px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--result) 78%, var(--text));
  color: var(--on-accent);
  font-size: var(--fs-md);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.25;
}
.w {
  --result: var(--success);
}
.d {
  --result: var(--draw);
}
.l {
  --result: var(--danger);
}
.form small {
  font-size: var(--fs-xs);
  font-weight: 500;
}
.opponent {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
