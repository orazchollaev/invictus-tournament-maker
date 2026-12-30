<script setup lang="ts">
import { computed, ref } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useI18n } from "vue-i18n"
import { ArrowLeft, UserRound } from "@lucide/vue"
import { AppButton, AppCard, AppEmptyState, AppIcon, AppListItem } from "@/shared/ui"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import { usePlayersStore } from "@/data/players/store"
import { useTeamsStore } from "@/data/teams/store"
import { usePlayerCareer } from "@/pages/player/composables/usePlayerCareer"
import PlayerCareerCard from "@/pages/player/components/PlayerCareerCard.vue"
import PlayerDetailHeader from "@/pages/player/components/PlayerDetailHeader.vue"
import PlayerHonoursCard from "@/pages/player/components/PlayerHonoursCard.vue"
import PlayerFormModal from "@/features/players/components/PlayerFormModal.vue"

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const playersStore = usePlayersStore()
const teamsStore = useTeamsStore()

const playerId = computed(() => route.params.id as string)
const player = computed(() => playersStore.byId(playerId.value))
const team = computed(() =>
  player.value ? teamsStore.teams.find((tm) => tm.id === player.value!.teamId) : undefined
)

const { totals, honours, hasCareer } = usePlayerCareer(() => player.value?.id)

const editing = ref(false)
</script>

<template>
  <div class="page">
    <AppCard v-if="!player" padding="md">
      <AppEmptyState :description="t('playerDetail.notFound')">
        <template #action>
          <AppButton @click="router.back()">
            <AppIcon :icon="ArrowLeft" />
            {{ t("common.back") }}
          </AppButton>
        </template>
      </AppEmptyState>
    </AppCard>

    <div v-else :style="{ '--rail-color': team?.color ?? 'var(--accent)' }">
      <PlayerDetailHeader
        :player="player"
        :team="team"
        @back="router.back()"
        @edit="editing = true"
      />

      <div class="stack">
        <AppCard>
          <div class="t-list-group">
            <AppListItem
              v-if="team"
              :title="team.name"
              :subtitle="t('common.team')"
              @open="router.push(`/teams/${team.id}`)"
            >
              <template #lead><TeamCrest :team="team" :size="36" /></template>
            </AppListItem>
            <!-- Nowhere to go without a team: the row opens the form that gives one. -->
            <AppListItem
              v-else
              :title="t('players.freeAgent')"
              :subtitle="t('common.team')"
              :lead-icon="UserRound"
              @open="editing = true"
            ></AppListItem>
          </div>
        </AppCard>

        <!-- Always rendered, zeros and all. Hiding it behind "has he played?"
           made the page look broken for anyone whose seasons predate match
           reports — the structure itself is the answer to "what is tracked". -->
        <PlayerCareerCard :totals="totals" :position="player.position" :empty="!hasCareer" />

        <PlayerHonoursCard v-if="honours.length" :honours="honours" />
      </div>
    </div>

    <PlayerFormModal v-if="editing && player" :player="player" @close="editing = false" />
  </div>
</template>
