<script setup lang="ts">
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppCard, AppChips } from "@/shared/ui"
import {
  directPromotionCountFor,
  getLeaguePlayoffData,
  promotionPlayoffOf,
  promotionPlayoffRange,
  relegationCountFor,
} from "@/domain"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import LeagueView from "@/features/standings/components/LeagueView.vue"
import PhasePanel from "./PhasePanel.vue"

/** The league table; one division at a time, with its promotion play-off, when there are several. */
const props = defineProps<{ tournament: Tournament; teams: Team[] }>()

/** The open division. Unused by a single table. */
const tierIdx = defineModel<number>("tierIdx", { required: true })

const { t } = useI18n()

const tiers = computed(() => {
  const list = props.tournament.tiers ?? []
  return list.length > 1 ? list : null
})

const playoffQualifiers = computed(() => {
  const playoff = getLeaguePlayoffData(props.tournament)
  return playoff?.enabled ? playoff.qualifierCount : 0
})

/** The open division's promotion play-off places, and the play-off once drawn. */
const promotionRange = computed(() => promotionPlayoffRange(props.tournament, tierIdx.value))
const promotionPlayoff = computed(() => promotionPlayoffOf(props.tournament, tierIdx.value))
</script>

<template>
  <template v-if="tiers">
    <div class="subtab-row">
      <AppChips
        class="no-swipe"
        :options="tiers.map((tier, ti) => ({ value: String(ti), label: tier.name }))"
        :model-value="String(tierIdx)"
        @update:model-value="(v) => (tierIdx = Number(v))"
      />
    </div>
    <Transition name="tab" mode="out-in">
      <div :key="tierIdx" class="tier-view">
        <LeagueView
          :tournament="tournament"
          :teams="teams"
          :league-override="tiers[tierIdx]?.league"
          :relegation-count-override="relegationCountFor(tournament, tierIdx)"
          :promotion-count="directPromotionCountFor(tournament, tierIdx)"
          :promotion-playoff-range="promotionRange ?? undefined"
          :playoff-qualifier-count="tierIdx === 0 ? playoffQualifiers : 0"
        />
        <!-- The division's promotion play-off: drawn automatically once its
             table is final, played like any knockout. -->
        <AppCard v-if="promotionRange" variant="outlined" :title="t('promotion.playoffTitle')">
          <!-- The bracket fills its parent's height, so it needs one. -->
          <div v-if="promotionPlayoff" class="tier-playoff-bracket">
            <PhasePanel :tournament="tournament" :phase-id="promotionPlayoff.id" :teams="teams" />
          </div>
          <p v-else class="tier-playoff-pending">
            {{
              t("promotion.playoffPending", {
                from: promotionRange.fromRank,
                to: promotionRange.toRank,
              })
            }}
          </p>
        </AppCard>
      </div>
    </Transition>
  </template>
  <LeagueView
    v-else
    :tournament="tournament"
    :teams="teams"
    :playoff-qualifier-count="playoffQualifiers"
  />
</template>

<style scoped>
.tier-view {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}

.tier-playoff-bracket {
  height: min(60vh, 460px);
}

.tier-playoff-pending {
  margin: 0;
  padding: var(--sp-2) var(--sp-4) var(--sp-4);
  text-align: center;
  color: var(--text-muted);
  font-size: var(--fs-sm);
}
</style>
