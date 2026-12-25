<script setup lang="ts">
/**
 * One team in the ranking: place, crest and name, rating, the change from its
 * last match and the recent trend. Tapping it opens the last few matches that
 * moved the rating.
 */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { ChevronDown, TrendingDown, TrendingUp, Minus } from "@lucide/vue"
import type { EloRow } from "@/domain"
import type { Team } from "@/domain/types/team"
import { AppIcon } from "@/shared/ui"
import TeamBadge from "@/features/teams/components/TeamBadge.vue"
import RatingSparkline from "./RatingSparkline.vue"

const props = defineProps<{ row: EloRow; rank: number; teams: Team[] }>()

const { t } = useI18n()
const open = ref(false)

const last = computed(() => props.row.history[props.row.history.length - 1])
const lastDelta = computed(() => Math.round(last.value?.delta ?? 0))
const trend = computed(() => [props.row.seed, ...props.row.history.map((h) => h.rating)].slice(-15))
const recent = computed(() => [...props.row.history].reverse().slice(0, 5))

function signed(n: number): string {
  const r = Math.round(n)
  return r > 0 ? `+${r}` : `${r}`
}
</script>

<template>
  <div class="rk-row" :class="{ 'rk-row--open': open }">
    <button type="button" class="rk-main" :aria-expanded="open" @click="open = !open">
      <span class="rk-rank">{{ rank }}</span>
      <span class="rk-team">
        <TeamBadge :team-id="row.teamId" :teams="teams" :size="18" />
      </span>
      <RatingSparkline :values="trend" />
      <span class="rk-rating">{{ Math.round(row.rating) }}</span>
      <span
        class="rk-delta"
        :class="lastDelta > 0 ? 'rk-delta--up' : lastDelta < 0 ? 'rk-delta--down' : ''"
        :title="t('ranking.lastChange')"
      >
        <AppIcon
          :icon="lastDelta > 0 ? TrendingUp : lastDelta < 0 ? TrendingDown : Minus"
          size="xs"
        />
        <bdi>{{ row.played ? signed(lastDelta) : "–" }}</bdi>
      </span>
      <AppIcon :icon="ChevronDown" size="xs" class="rk-chevron" />
    </button>

    <div v-if="open" class="rk-history">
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
          :class="h.delta > 0.5 ? 'rk-delta--up' : h.delta < -0.5 ? 'rk-delta--down' : ''"
        >
          {{ signed(h.delta) }}
        </bdi>
      </div>
      <p class="rk-seed">
        {{ t("ranking.seed", { n: Math.round(row.seed), played: row.played }) }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.rk-row {
  border-top: 1px solid var(--border-light);
}
.rk-row:first-child {
  border-top: none;
}
.rk-main {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  width: 100%;
  padding: var(--sp-2) var(--sp-3);
  background: none;
  border: none;
  color: var(--text);
  font: inherit;
  text-align: start;
  cursor: pointer;
}
.rk-main:hover {
  background: var(--bg-hover);
}
.rk-rank {
  flex-shrink: 0;
  width: 2ch;
  text-align: end;
  font-size: var(--fs-sm);
  font-weight: 700;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.rk-team {
  flex: 1;
  min-width: 0;
  overflow: hidden;
}
.rk-rating {
  flex-shrink: 0;
  min-width: 4ch;
  text-align: end;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.rk-delta {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 2px;
  min-width: 5ch;
  font-size: var(--fs-xs);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.rk-delta--up {
  color: var(--success);
}
.rk-delta--down {
  color: var(--danger);
}
.rk-chevron {
  flex-shrink: 0;
  color: var(--text-muted);
  transition: transform 0.15s;
}
.rk-row--open .rk-chevron {
  transform: rotate(180deg);
}

.rk-history {
  padding-block: 0 var(--sp-2);
  padding-inline: calc(var(--sp-3) + 2ch + var(--sp-2)) var(--sp-3);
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
.rk-empty,
.rk-seed {
  margin: var(--sp-1) 0 0;
  color: var(--text-muted);
  font-size: var(--fs-xs);
}
</style>
