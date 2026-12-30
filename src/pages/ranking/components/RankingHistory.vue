<script setup lang="ts">
/** The last few matches that moved a team's rating. */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import type { EloRow } from "@/domain"
import type { Team } from "@/domain/types/team"
import TeamBadge from "@/features/teams/components/TeamBadge.vue"
import { signed } from "../utils/signed"

const props = defineProps<{ row: EloRow; teams: Team[] }>()

const { t } = useI18n()
const recent = computed(() => [...props.row.history].reverse().slice(0, 5))
</script>

<template>
  <div class="rk-history">
    <p v-if="!recent.length" class="rk-empty">{{ t("ranking.noMatches") }}</p>
    <div v-for="(h, i) in recent" :key="i" class="rk-hist-row">
      <span class="rk-hist-vs">{{ t("common.vs") }}</span>
      <TeamBadge :team-id="h.opponentId" :teams="teams" :size="14" />
      <bdi class="rk-hist-score">{{ h.goalsFor }}–{{ h.goalsAgainst }}</bdi>
      <span class="rk-hist-where">
        {{ h.tournamentName }} · {{ t("ranking.season", { n: h.season }) }}
      </span>
      <bdi
        class="rk-hist-delta"
        :class="h.delta > 0.5 ? 'rk-hist-delta--up' : h.delta < -0.5 ? 'rk-hist-delta--down' : ''"
      >
        {{ signed(h.delta) }}
      </bdi>
    </div>
    <p class="rk-seed">
      {{ t("ranking.seed", { n: Math.round(row.seed), played: row.played }) }}
    </p>
  </div>
</template>

<style scoped>
.rk-history {
  padding: 0 var(--sp-3) var(--sp-3);
  font-size: var(--fs-sm);
}
.rk-hist-row {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding-block: 3px;
  min-width: 0;
}
.rk-hist-vs,
.rk-hist-where {
  color: var(--text-muted);
  font-size: var(--fs-xs);
}
.rk-hist-where {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rk-hist-score {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.rk-hist-delta {
  flex-shrink: 0;
  min-width: 4ch;
  text-align: end;
  font-variant-numeric: tabular-nums;
}
.rk-hist-delta--up {
  color: var(--success);
}
.rk-hist-delta--down {
  color: var(--danger);
}
.rk-empty,
.rk-seed {
  margin: var(--sp-1) 0 0;
  color: var(--text-muted);
  font-size: var(--fs-xs);
}
</style>
