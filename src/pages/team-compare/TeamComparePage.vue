<script setup lang="ts">
import { computed } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useI18n } from "vue-i18n"
import { ArrowLeftRight, Swords } from "@lucide/vue"
import { resolvePower } from "@/domain"
import { useTeamsStore } from "@/data/teams/store"
import { useTournamentStore } from "@/data/tournament/store"
import { AppButton, AppCard, AppEmptyState, AppIcon, AppPageHeader, AppSelect } from "@/shared/ui"
import TeamBadge from "@/features/teams/components/TeamBadge.vue"
import CompareFriendlyCard from "@/pages/team-compare/components/CompareFriendlyCard.vue"
import CompareStatRow from "@/pages/team-compare/components/CompareStatRow.vue"
import TeamMatchList from "@/features/teams/components/TeamMatchList.vue"
import { useHeadToHead } from "@/pages/team-compare/composables/useHeadToHead"

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const teamsStore = useTeamsStore()
const tournamentStore = useTournamentStore()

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

// A team cannot face itself, so each picker hides the other's choice.
function optionsExcluding(otherId: string) {
  return teamsStore.teams
    .filter((x) => x.id !== otherId)
    .map((x) => ({ value: x.id, label: x.name, team: x }))
    .sort((p, q) => p.label.localeCompare(q.label))
}
const optionsA = computed(() => optionsExcluding(bId.value))
const optionsB = computed(() => optionsExcluding(aId.value))

function swap() {
  router.replace({ query: { ...route.query, a: bId.value, b: aId.value } })
}

// Fixed per side, not the team colours: two blue teams must still read as two sides.
const colorA = "var(--accent)"
const colorB = "color-mix(in srgb, var(--text) 40%, transparent)"

function titles(id: string) {
  return tournamentStore.tournaments.filter((x) => x.winnerId === id).length
}

// Segments of the head-to-head bar; a zero-width segment is simply not drawn.
const split = computed(() => {
  const n = summary.value.played
  const pct = (v: number) => (n > 0 ? (v / n) * 100 : 0)
  return { a: pct(summary.value.winsA), d: pct(summary.value.draws), b: pct(summary.value.winsB) }
})

/** The rows of the overall comparison, in reading order. */
const statRows = computed(() => {
  const a = teamA.value
  const b = teamB.value
  if (!a || !b) return []
  return [
    { key: "power", label: t("teams.detail.powerRating"), a: resolvePower(a), b: resolvePower(b) },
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
    <AppPageHeader
      :title="friendlyFirst ? t('teams.friendly.title') : t('teams.compare.title')"
      :subtitle="teamA && teamB ? `${teamA.name} – ${teamB.name}` : undefined"
      @back="router.back()"
    />

    <AppCard v-if="teamsStore.teams.length < 2" padding="md">
      <AppEmptyState :icon="Swords" :description="t('teams.compare.needTwoTeams')" />
    </AppCard>

    <div v-else class="stack">
      <!-- The matchup: who is being compared, and how their meetings went. One
           card, so the two teams are named once rather than twice. -->
      <AppCard padding="md">
        <div class="pickers">
          <AppSelect
            v-model="aId"
            :options="optionsA"
            searchable
            :placeholder="t('teams.compare.pickTeam')"
            :search-placeholder="t('teams.searchPlaceholder')"
            :empty-text="t('teams.compare.noTeams')"
          >
            <template #option="{ option }">
              <TeamBadge :team="option.team" :size="16" />
            </template>
            <template #value="{ option }">
              <TeamBadge v-if="option" :team="option.team" :size="16" />
            </template>
          </AppSelect>
          <AppButton
            icon-only
            :disabled="!aId && !bId"
            :aria-label="t('teams.compare.swap')"
            :title="t('teams.compare.swap')"
            @click="swap"
          >
            <AppIcon :icon="ArrowLeftRight" size="sm" />
          </AppButton>
          <AppSelect
            v-model="bId"
            :options="optionsB"
            searchable
            :placeholder="t('teams.compare.pickTeam')"
            :search-placeholder="t('teams.searchPlaceholder')"
            :empty-text="t('teams.compare.noTeams')"
          >
            <template #option="{ option }">
              <TeamBadge :team="option.team" :size="16" />
            </template>
            <template #value="{ option }">
              <TeamBadge v-if="option" :team="option.team" :size="16" />
            </template>
          </AppSelect>
        </div>

        <div class="h2h">
          <p v-if="!teamA || !teamB" class="h2h-note">{{ t("teams.compare.pickBoth") }}</p>
          <template v-else-if="summary.played">
            <div class="h2h-score">
              <div class="h2h-cell">
                <span class="h2h-num" :style="{ color: colorA }">{{ summary.winsA }}</span>
                <span class="h2h-caption">{{ t("teams.detail.wins") }}</span>
              </div>
              <div class="h2h-cell">
                <span class="h2h-num h2h-num--draw">{{ summary.draws }}</span>
                <span class="h2h-caption">{{ t("teams.detail.draws") }}</span>
              </div>
              <div class="h2h-cell">
                <span class="h2h-num" :style="{ color: colorB }">{{ summary.winsB }}</span>
                <span class="h2h-caption">{{ t("teams.detail.wins") }}</span>
              </div>
            </div>
            <div class="split-bar">
              <span v-if="split.a" :style="{ width: split.a + '%', background: colorA }" />
              <span v-if="split.d" :style="{ width: split.d + '%', background: 'var(--draw)' }" />
              <span v-if="split.b" :style="{ width: split.b + '%', background: colorB }" />
            </div>
            <p class="h2h-note">
              {{ t("teams.compare.goals", { a: summary.goalsA, b: summary.goalsB }) }}
              ·
              {{ t("teams.detail.matchCount", { n: summary.played }) }}
            </p>
          </template>
          <p v-else class="h2h-note">{{ t("teams.compare.neverMet") }}</p>
        </div>
      </AppCard>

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
            :color-a="colorA"
            :color-b="colorB"
          />
        </AppCard>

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
  </div>
</template>

<style scoped>
.pickers {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: var(--sp-2);
}

/* Head-to-head, under the pickers it describes. */
.h2h {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-2);
  margin-top: var(--sp-3);
  padding-top: var(--sp-3);
  border-top: 1px solid var(--border-light);
}

.h2h-score {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  width: 100%;
}
.h2h-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}
.h2h-num {
  font-family: var(--font);
  font-size: var(--fs-xl);
  line-height: 1;
}
.h2h-num--draw {
  color: var(--draw);
}
.h2h-caption {
  font-size: var(--fs-xs);
  color: var(--text-muted);
}

.split-bar {
  display: flex;
  width: 100%;
  height: 6px;
  gap: 2px;
  border-radius: 3px;
  overflow: hidden;
}

.h2h-note {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-muted);
  text-align: center;
}
</style>
