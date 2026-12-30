<script setup lang="ts">
import { computed, ref } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useI18n } from "vue-i18n"
import { ArrowLeft, ArrowLeftRight, Swords } from "@lucide/vue"
import { resolvePower } from "@/domain"
import { useRankingStore } from "@/data/ranking/store"
import { useTeamsStore } from "@/data/teams/store"
import { useTournamentStore } from "@/data/tournament/store"
import { AppBigStats, AppButton, AppCard, AppEmptyState, AppIcon, AppPageHeader } from "@/shared/ui"
import CompareFriendlyCard from "@/pages/team-compare/components/CompareFriendlyCard.vue"
import CompareSide from "@/pages/team-compare/components/CompareSide.vue"
import CompareStatRow from "@/pages/team-compare/components/CompareStatRow.vue"
import CompareTeamSheet from "@/pages/team-compare/components/CompareTeamSheet.vue"
import TeamMatchList from "@/features/teams/components/TeamMatchList.vue"
import { useHeadToHead } from "@/pages/team-compare/composables/useHeadToHead"
import { teamColorVars } from "@/shared/constants/tournamentColors"

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const teamsStore = useTeamsStore()
const tournamentStore = useTournamentStore()
const ranking = useRankingStore()

// The pair lives in the query so the page survives a refresh and the back button
// returns to the same comparison.
function queryId(key: "a" | "b") {
  const v = route.query[key]
  return typeof v === "string" ? v : ""
}
const aId = computed({
  get: () => queryId("a"),
  set: (a) => router.replace({ query: { ...route.query, a } }),
})
const bId = computed({
  get: () => queryId("b"),
  set: (b) => router.replace({ query: { ...route.query, b } }),
})

// Opened from a "Friendly match" entry: the friendly card leads, straight under
// the matchup, instead of waiting below the stats.
const friendlyFirst = computed(() => route.query.friendly === "1")

const teamA = computed(() => teamsStore.teams.find((x) => x.id === aId.value))
const teamB = computed(() => teamsStore.teams.find((x) => x.id === bId.value))

const { statsA, statsB, meetings, summary } = useHeadToHead(
  computed(() => tournamentStore.tournaments),
  aId,
  bId
)

/** The side whose team is being picked. */
const picking = ref<"a" | "b" | null>(null)
// A team cannot face itself, so each side is not offered the other's choice.
const pickable = computed(() => {
  const other = picking.value === "a" ? bId.value : aId.value
  return teamsStore.teams.filter((x) => x.id !== other)
})
function onPick(id: string) {
  if (picking.value === "a") aId.value = id
  else bId.value = id
}

function swap() {
  router.replace({ query: { ...route.query, a: bId.value, b: aId.value } })
}

function titles(id: string) {
  return tournamentStore.tournaments.filter((x) => x.winnerId === id).length
}

const headToHead = computed(() => [
  { label: teamA.value?.name ?? "", value: summary.value.winsA },
  { label: t("teams.detail.draws"), value: summary.value.draws },
  { label: teamB.value?.name ?? "", value: summary.value.winsB },
])

/** The colours as the top half draws them, a team without a usable one included. */
const colorOf = (team: typeof teamA.value) => teamColorVars(team)["--t-color"]
const elo = (id: string) => Math.round(ranking.rowOf(id)?.rating ?? 0)

/** The rows of the overall comparison, in reading order. */
const statRows = computed(() => {
  const a = teamA.value
  const b = teamB.value
  if (!a || !b) return []
  return [
    { key: "power", label: t("teams.detail.powerRating"), a: resolvePower(a), b: resolvePower(b) },
    { key: "elo", label: t("ranking.rating"), a: elo(a.id), b: elo(b.id) },
    { key: "titles", label: t("teams.detail.titles"), a: titles(a.id), b: titles(b.id) },
    {
      key: "played",
      label: t("teams.detail.played"),
      a: statsA.value.played,
      b: statsB.value.played,
    },
    {
      key: "winRate",
      label: t("teams.detail.winRate"),
      a: statsA.value.winRate,
      b: statsB.value.winRate,
      suffix: "%",
    },
    { key: "gf", label: t("teams.detail.goalsFor"), a: statsA.value.gf, b: statsB.value.gf },
  ]
})
</script>

<template>
  <div class="page">
    <template v-if="teamsStore.teams.length < 2">
      <AppPageHeader :title="t('teams.compare.title')" @back="router.back()" />
      <AppCard padding="md">
        <AppEmptyState :icon="Swords" :description="t('teams.compare.needTwoTeams')" />
      </AppCard>
    </template>

    <div v-else class="stack">
      <h1 class="visually-hidden">
        {{ friendlyFirst ? t("teams.friendly.title") : t("teams.compare.title") }}
      </h1>
      <div class="versus">
        <CompareSide
          :team="teamA"
          :power="teamA ? resolvePower(teamA) : 0"
          @click="picking = 'a'"
        />
        <CompareSide
          :team="teamB"
          :power="teamB ? resolvePower(teamB) : 0"
          @click="picking = 'b'"
        />
        <AppButton icon-only class="back" :aria-label="t('common.back')" @click="router.back()">
          <AppIcon :icon="ArrowLeft" size="md" />
        </AppButton>
        <AppButton
          icon-only
          pill
          class="swap"
          :disabled="!aId && !bId"
          :aria-label="t('teams.compare.swap')"
          :title="t('teams.compare.swap')"
          @click="swap"
        >
          <AppIcon :icon="ArrowLeftRight" size="md" />
        </AppButton>
      </div>

      <p v-if="!teamA || !teamB" class="note">{{ t("teams.compare.pickBoth") }}</p>

      <template v-if="teamA && teamB">
        <CompareFriendlyCard
          v-if="friendlyFirst"
          :home-team="teamA"
          :away-team="teamB"
          :teams="teamsStore.teams"
        />

        <AppCard :title="t('teams.compare.overall')">
          <CompareStatRow
            v-for="row in statRows"
            :key="row.key"
            :label="row.label"
            :a="row.a"
            :b="row.b"
            :suffix="row.suffix"
            :color-a="colorOf(teamA)"
            :color-b="colorOf(teamB)"
          />
        </AppCard>

        <AppCard v-if="summary.played" :title="t('teams.compare.headToHead')">
          <AppBigStats :items="headToHead" />
          <p class="note goals">
            {{ t("teams.compare.goals", { a: summary.goalsA, b: summary.goalsB }) }}
            ·
            {{ t("teams.detail.matchCount", { n: summary.played }) }}
          </p>
        </AppCard>
        <p v-else class="note">{{ t("teams.compare.neverMet") }}</p>

        <CompareFriendlyCard
          v-if="!friendlyFirst"
          :home-team="teamA"
          :away-team="teamB"
          :teams="teamsStore.teams"
        />

        <AppCard v-if="meetings.length">
          <TeamMatchList
            selected="all"
            :matches="meetings"
            :teams="teamsStore.teams"
            :tournament-options="[]"
          />
        </AppCard>
      </template>
    </div>

    <CompareTeamSheet v-if="picking" :teams="pickable" @pick="onPick" @close="picking = null" />
  </div>
</template>

<style scoped>
.versus {
  position: relative;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border-radius: var(--radius-lg);
  overflow: hidden;
}
/* On a team's colour, whichever it is, so both carry their own surface. */
.back {
  position: absolute;
  top: var(--sp-2);
  inset-inline-start: var(--sp-2);
}
.swap {
  position: absolute;
  top: 50%;
  left: 50%;
  translate: -50% -50%;
}
.swap:disabled {
  opacity: 1;
  color: var(--text-muted);
}

.note {
  margin: 0;
  padding: var(--sp-3);
  color: var(--text-muted);
  text-align: center;
}
.goals {
  padding-top: 0;
  font-size: var(--fs-sm);
}

/* Edge to edge on a phone, as a coloured page header. */
@media (max-width: 600px) {
  .versus {
    margin: calc(var(--sp-2) * -1) calc(var(--sp-2) * -1) 0;
    border-radius: 0;
  }
}
</style>
