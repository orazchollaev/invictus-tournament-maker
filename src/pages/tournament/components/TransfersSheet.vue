<script setup lang="ts">
/**
 * The transfer window that ran before this season: who signed for whom, and
 * who went the other way. Opens by itself when a new season starts with
 * automatic transfers, and again from the tournament's ⋯ menu.
 */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { ArrowRight } from "@lucide/vue"
import { AppIcon, AppSheet } from "@/shared/ui"
import type { Team } from "@/domain/types/team"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import PlayerAvatar from "@/features/players/components/PlayerAvatar.vue"
import { usePlayersStore } from "@/data/players/store"
import type { TransferDeal } from "@/domain"

const props = defineProps<{
  deals: TransferDeal[]
  teams: Team[]
}>()

defineEmits<{ close: [] }>()

const { t } = useI18n()
const playersStore = usePlayersStore()

const teamsById = computed(() => new Map(props.teams.map((team) => [team.id, team])))

const rows = computed(() =>
  props.deals.map((deal) => {
    const player = playersStore.byId(deal.playerId)
    const swapped = playersStore.byId(deal.swappedId)
    const swappedName = swapped?.name ?? "?"
    return {
      key: deal.playerId,
      player,
      from: teamsById.value.get(deal.fromTeamId),
      to: teamsById.value.get(deal.toTeamId),
      // A free agent's replacement is released; anyone else's joins the selling club.
      other: deal.fromTeamId
        ? t("tournament.transfers.exchange", { name: swappedName })
        : t("tournament.transfers.released", { name: swappedName }),
    }
  })
)
</script>

<template>
  <AppSheet
    :title="t('tournament.transfers.title')"
    :subtitle="t('tournament.transfers.count', { n: deals.length })"
    width="440px"
    @close="$emit('close')"
  >
    <ul class="ts-list">
      <li v-for="row in rows" :key="row.key" class="ts-row">
        <PlayerAvatar
          :name="row.player?.name ?? '?'"
          :color="row.to?.color ?? 'var(--border)'"
          :image="row.player?.image"
          :face="row.player?.face"
          :size="36"
        />
        <div class="ts-main">
          <span class="ts-name">
            {{ row.player?.name ?? "?" }}
            <span v-if="row.player" class="ts-meta">
              {{ row.player.position }} · {{ row.player.power }}
            </span>
          </span>
          <span class="ts-move">
            <TeamCrest v-if="row.from" :team="row.from" :size="16" />
            <span class="ts-team">{{ row.from?.name ?? t("tournament.transfers.freeAgent") }}</span>
            <AppIcon :icon="ArrowRight" size="xs" class="ts-arrow" />
            <TeamCrest v-if="row.to" :team="row.to" :size="16" />
            <span class="ts-team ts-team--to">{{ row.to?.name ?? "?" }}</span>
          </span>
          <span class="ts-other">{{ row.other }}</span>
        </div>
      </li>
    </ul>
  </AppSheet>
</template>

<style scoped>
.ts-list {
  margin: 0;
  padding: var(--sp-2) var(--sp-4) var(--sp-4);
  list-style: none;
}
.ts-row {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-3);
  padding: var(--sp-3) 0;
}
.ts-row + .ts-row {
  border-top: 1px solid var(--border-light);
}
.ts-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.ts-name {
  font-weight: 600;
}
.ts-meta {
  margin-inline-start: var(--sp-1);
  font-size: var(--fs-xs);
  font-weight: 400;
  color: var(--text-muted);
}
.ts-move {
  display: flex;
  align-items: center;
  gap: var(--sp-1-5);
  min-width: 0;
  font-size: var(--fs-sm);
}
.ts-team {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text-muted);
}
.ts-team--to {
  color: var(--text);
  font-weight: 600;
}
.ts-arrow {
  flex: none;
  color: var(--text-muted);
}
.ts-other {
  font-size: var(--fs-xs);
  color: var(--text-muted);
}
/* The arrow points the way the move reads. */
[dir="rtl"] .ts-arrow {
  transform: scaleX(-1);
}
</style>
