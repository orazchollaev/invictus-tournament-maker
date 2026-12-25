<script setup lang="ts">
import { computed, ref } from "vue"
import { AppButton, AppCard, AppChip, AppModal } from "@/shared/ui"
import type { Tournament } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import TeamBadge from "@/features/teams/components/TeamBadge.vue"
import { computeSeasonMoves } from "@/domain"
import { useI18n } from "vue-i18n"

const props = defineProps<{
  tournament: Tournament
  allTeams: Team[]
}>()

const emit = defineEmits<{
  confirm: []
  close: []
}>()

const { t } = useI18n()

const modal = ref<InstanceType<typeof AppModal> | null>(null)

/** The same moves the store will apply on confirm, so the preview cannot drift. */
const moves = computed(() => computeSeasonMoves(props.tournament))

function moveOf(teamId: string): "up" | "playoffUp" | "down" | null {
  if (moves.value.playoffWinners.has(teamId)) return "playoffUp"
  if (moves.value.promoted.has(teamId)) return "up"
  if (moves.value.relegated.has(teamId)) return "down"
  return null
}
</script>

<template>
  <AppModal
    ref="modal"
    :title="t('promotion.seasonTitle', { name: tournament.name })"
    :width="'min(520px, calc(100vw - 32px))'"
    @close="emit('close')"
  >
    <div class="mt-modal-body">
      <AppCard
        v-for="(tier, ti) in tournament.tiers"
        :key="ti"
        variant="outlined"
        :title="tier.name"
      >
        <div class="mt-tier-rows">
          <div
            v-for="(row, rank) in tier.league.standings"
            :key="row.teamId"
            class="mt-tier-row"
            :class="{
              'mt-row--promoted': moveOf(row.teamId) === 'up' || moveOf(row.teamId) === 'playoffUp',
              'mt-row--relegated': moveOf(row.teamId) === 'down',
            }"
          >
            <span class="mt-rank">{{ rank + 1 }}</span>
            <TeamBadge
              :team="allTeams.find((t) => t.id === row.teamId)"
              :size="16"
              :fallback="row.teamId"
              class="mt-name"
            />
            <span class="mt-pts">{{ row.pts }} {{ t("progressChart.pts") }}</span>
            <AppChip v-if="moveOf(row.teamId) === 'up'" variant="success">
              ↑ {{ t("promotion.up") }}
            </AppChip>
            <AppChip v-else-if="moveOf(row.teamId) === 'playoffUp'" variant="success">
              ↑ {{ t("promotion.playoffShort") }}
            </AppChip>
            <AppChip v-else-if="moveOf(row.teamId) === 'down'" variant="danger">
              ↓ {{ t("promotion.down") }}
            </AppChip>
          </div>
        </div>
      </AppCard>
    </div>
    <template #footer>
      <AppButton variant="filled" size="md" @click="modal?.close(() => emit('confirm'))">
        {{ t("tournament.newSeason") }} →
      </AppButton>
      <AppButton @click="modal?.close()">{{ t("common.cancel") }}</AppButton>
    </template>
  </AppModal>
</template>

<style src="./detail.css"></style>
