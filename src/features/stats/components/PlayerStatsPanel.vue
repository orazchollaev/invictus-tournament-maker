<script setup lang="ts">
/**
 * Player rankings for one tournament: scorers, assists, ratings, keepers.
 * One ranking is on screen at a time — four of them stacked would bury the
 * one the reader came for.
 */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { useRouter } from "vue-router"
import { Goal } from "@lucide/vue"
import { AppButtonGroup, AppEmptyState } from "@/shared/ui"
import PlayerRankedList from "@/features/players/components/PlayerRankedList.vue"
import type { Tournament } from "@/domain/types/tournament"
import {
  useTournamentPlayerStats,
  MIN_APPS_FOR_RATING,
  type PlayerStatRow,
} from "../composables/useTournamentPlayerStats"

const props = defineProps<{ tournament: Tournament }>()

const { t } = useI18n()
const router = useRouter()

const { hasPlayerStats, topScorers, topAssists, topRated, keepers } = useTournamentPlayerStats(
  () => props.tournament
)

type ListKey = "scorers" | "assists" | "rated" | "keepers"
const active = ref<ListKey>("scorers")

const options = computed(() =>
  (["scorers", "assists", "rated", "keepers"] as const).map((value) => ({
    value,
    label: t(`playerStats.${value}`),
  }))
)

/** What each ranking is ranked by, and the number that puts it in context. */
const ranking = computed(() => {
  const goals = (r: PlayerStatRow) => `${r.goals} ${t("playerDetail.goals")}`
  const apps = (r: PlayerStatRow) => `${r.apps} ${t("playerDetail.apps")}`
  switch (active.value) {
    case "assists":
      return {
        rows: topAssists.value,
        unit: t("playerDetail.assists"),
        value: (r: PlayerStatRow) => r.assists,
        sub: goals,
      }
    case "rated":
      return {
        rows: topRated.value,
        unit: t("playerStats.colRating"),
        value: (r: PlayerStatRow) => r.rating.toFixed(1),
        sub: apps,
      }
    case "keepers":
      return {
        rows: keepers.value,
        unit: t("playerDetail.cleanSheets"),
        value: (r: PlayerStatRow) => r.cleanSheets,
        sub: (r: PlayerStatRow) =>
          `${r.saves} ${t("playerDetail.saves")} · ${r.conceded} ${t("playerDetail.conceded")}`,
      }
    default:
      return {
        rows: topScorers.value,
        unit: t("playerDetail.goals"),
        value: (r: PlayerStatRow) => r.goals,
        sub: (r: PlayerStatRow) => `${r.assists} ${t("playerDetail.assists")} · ${apps(r)}`,
      }
  }
})

/** A big tournament has over a thousand players; nobody reads past the top of a ranking. */
const MAX_ROWS = 100
const items = computed(() => {
  const { rows, value, sub } = ranking.value
  return rows.slice(0, MAX_ROWS).map((r) => ({
    playerId: r.playerId,
    name: r.name,
    teamId: r.teamId,
    value: value(r),
    sub: sub(r),
  }))
})

const emptyHint = computed(() =>
  active.value === "rated"
    ? t("playerStats.emptyRated", { count: MIN_APPS_FOR_RATING })
    : t("playerStats.emptyHint")
)
</script>

<template>
  <div class="player-stats">
    <AppEmptyState
      v-if="!hasPlayerStats"
      :icon="Goal"
      :title="t('playerStats.emptyTitle')"
      :description="t('playerStats.emptyDesc')"
    />
    <template v-else>
      <AppButtonGroup
        block
        :options="options"
        :model-value="active"
        @update:model-value="(v) => (active = v as ListKey)"
      />
      <PlayerRankedList
        v-if="items.length"
        :items="items"
        :label="t(`playerStats.${active}`)"
        :unit="ranking.unit"
        @open="(id) => router.push(`/players/${id}`)"
      />
      <p v-else class="empty-inline">{{ emptyHint }}</p>
    </template>
  </div>
</template>

<style scoped>
.player-stats {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
</style>
