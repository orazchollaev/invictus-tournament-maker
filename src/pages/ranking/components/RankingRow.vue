<script setup lang="ts">
/**
 * One team in the ranking: place, crest and name, the recent trend, rating and
 * the change from its last match. Tapping it opens the last few matches that
 * moved the rating.
 */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { ChevronDown } from "@lucide/vue"
import type { EloRow } from "@/domain"
import type { Team } from "@/domain/types/team"
import { AppIcon } from "@/shared/ui"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import RankingHistory from "./RankingHistory.vue"
import RatingSparkline from "./RatingSparkline.vue"
import { signed } from "../utils/signed"

const props = defineProps<{ row: EloRow; rank: number; team: Team; teams: Team[] }>()

const { t } = useI18n()
const open = ref(false)

const last = computed(() => props.row.history[props.row.history.length - 1])
const lastDelta = computed(() => Math.round(last.value?.delta ?? 0))
const trend = computed(() => [props.row.seed, ...props.row.history.map((h) => h.rating)].slice(-15))
</script>

<template>
  <div class="rk-row" :class="{ 'rk-row--open': open }">
    <button type="button" class="rk-main" :aria-expanded="open" @click="open = !open">
      <span class="rk-rank">{{ rank }}</span>
      <TeamCrest :team="team" :size="32" />
      <span class="rk-team">{{ team.name }}</span>
      <RatingSparkline :values="trend" :width="56" class="rk-trend" />
      <span class="rk-rating">{{ Math.round(row.rating) }}</span>
      <bdi
        class="rk-delta"
        :class="lastDelta > 0 ? 'rk-delta--up' : lastDelta < 0 ? 'rk-delta--down' : ''"
        :title="t('ranking.lastChange')"
      >
        {{ row.played ? signed(lastDelta) : "–" }}
      </bdi>
      <AppIcon :icon="ChevronDown" size="xs" class="rk-chevron" />
    </button>

    <RankingHistory v-if="open" :row="row" :teams="teams" />
  </div>
</template>

<style scoped>
.rk-row + .rk-row {
  border-top: 1px solid var(--border-light);
}
.rk-main,
.rk-main:hover {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  width: 100%;
  min-height: 52px;
  padding: var(--sp-2) var(--sp-3);
  background: none;
  border: none;
  border-radius: 0;
  box-shadow: none;
  color: var(--text);
  font: inherit;
  text-align: start;
  cursor: pointer;
}
.rk-main:hover {
  background: var(--bg-hover);
}
.rk-main:focus-visible {
  box-shadow: inset var(--focus-ring);
}
.rk-rank {
  flex-shrink: 0;
  min-width: 2ch;
  font-size: var(--fs-sm);
  font-weight: 700;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.rk-team {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--fs-base);
  font-weight: 600;
}
.rk-rating {
  flex-shrink: 0;
  min-width: 4ch;
  text-align: end;
  font-size: var(--fs-base);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.rk-delta {
  flex-shrink: 0;
  min-width: 4ch;
  text-align: end;
  font-size: var(--fs-sm);
  font-weight: 600;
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

/* The name matters more than the trend. */
@media (max-width: 359px) {
  .rk-trend {
    display: none;
  }
}
</style>
