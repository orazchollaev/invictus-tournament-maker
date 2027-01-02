<script setup lang="ts">
/** All-time player totals for one tournament series. */
import { computed, ref } from "vue"
import { useRouter } from "vue-router"
import { useI18n } from "vue-i18n"
import { Goal } from "@lucide/vue"
import { AppEmptyState } from "@/shared/ui"
import PlayerRankedList from "@/features/players/components/PlayerRankedList.vue"
import { useRevealOnScroll } from "@/shared/composables/useRevealOnScroll"
import type { AllTimePlayerRow } from "../composables/useHistoryPlayerStats"

const props = defineProps<{ players: AllTimePlayerRow[] }>()

const { t } = useI18n()
const router = useRouter()

const sentinel = ref<HTMLElement | null>(null)
const { shown } = useRevealOnScroll(sentinel, () => props.players, 50)

const items = computed(() =>
  shown.value.map((p) => ({
    playerId: p.playerId,
    name: p.name,
    teamId: p.teamId,
    value: p.goals,
    sub: [
      `${p.seasons} ${t("common.season", p.seasons === 1 ? 1 : 2)}`,
      `${p.assists} ${t("playerDetail.assists")}`,
      p.rating.toFixed(1),
    ].join(" · "),
  }))
)
</script>

<template>
  <AppEmptyState
    v-if="!players.length"
    :icon="Goal"
    :title="t('history.players.emptyTitle')"
    :description="t('history.players.emptyDesc')"
  />
  <PlayerRankedList
    v-else
    :items="items"
    :label="t('playerStats.scorers')"
    :unit="t('playerDetail.goals')"
    @open="(id) => router.push(`/players/${id}`)"
  />
  <div ref="sentinel" />
</template>
