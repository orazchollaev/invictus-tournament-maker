<script setup lang="ts">
/**
 * Career totals across every tournament and season: three headline numbers,
 * then the rest as a list. Keepers lead with clean sheets instead of goals and
 * get saves and goals conceded, which say nothing about a striker.
 */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppBigStats, AppCard, AppStatList } from "@/shared/ui"
import type { CareerTotals } from "../composables/usePlayerCareer"
import type { PlayerPosition } from "@/domain/types/player"

const props = withDefaults(
  defineProps<{
    totals: CareerTotals
    position: PlayerPosition
    /** No matches on record yet — show the shape, explain the zeros. */
    empty?: boolean
  }>(),
  { empty: false }
)

const { t } = useI18n()

const rating = (value: number) => (value ? value.toFixed(1) : "–")
const stats = computed(() => {
  const { totals, position } = props
  const goals = { label: t("playerDetail.goals"), value: totals.goals }
  const cleanSheets = { label: t("playerDetail.cleanSheets"), value: totals.cleanSheets }
  const keeper = position === "GK"
  return {
    headline: [
      { label: t("playerDetail.apps"), value: totals.apps },
      keeper ? cleanSheets : goals,
      { label: t("playerDetail.avgRating"), value: rating(totals.rating) },
    ],
    rest: [
      { label: t("playerDetail.bestRating"), value: rating(totals.bestRating) },
      ...(keeper
        ? [
            { label: t("playerDetail.saves"), value: totals.saves },
            { label: t("playerDetail.conceded"), value: totals.conceded },
            goals,
          ]
        : []),
      { label: t("playerDetail.assists"), value: totals.assists },
      ...(keeper ? [] : [cleanSheets]),
      { label: t("playerDetail.yellowCards"), value: totals.yellow },
      { label: t("playerDetail.redCards"), value: totals.red },
      { label: t("playerDetail.injuries"), value: totals.injuries },
      {
        label: t("playerDetail.matchesMissedToInjury"),
        value: totals.matchesMissedToInjury,
      },
    ],
  }
})
</script>

<template>
  <AppCard :title="t('playerDetail.careerTitle')">
    <AppBigStats :items="stats.headline" />
    <p v-if="empty" class="empty-note">{{ t("playerDetail.emptyDesc") }}</p>
  </AppCard>
  <AppCard>
    <AppStatList :items="stats.rest" />
  </AppCard>
</template>

<style scoped>
.empty-note {
  margin: 0;
  padding: 0 var(--sp-3) var(--sp-3);
  font-size: var(--fs-sm);
  color: var(--text-muted);
  text-align: center;
}
</style>
