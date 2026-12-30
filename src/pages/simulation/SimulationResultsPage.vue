<script setup lang="ts">
import { computed, ref } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useI18n } from "vue-i18n"

import { Download, BarChart2, ImageDown, Trophy, Medal, Users } from "@lucide/vue"
import TeamBadge from "@/features/teams/components/TeamBadge.vue"
import {
  AppButton,
  AppCard,
  AppEmptyState,
  AppIcon,
  AppPageHeader,
  AppSubTabBar,
  AppTable,
} from "@/shared/ui"
import SimFinalsList from "@/pages/simulation/components/SimFinalsList.vue"
import SimPositionsTable from "@/pages/simulation/components/SimPositionsTable.vue"
import SimRoundReachTable from "@/pages/simulation/components/SimRoundReachTable.vue"

import { useTournamentStore } from "@/data/tournament/store"
import { useTeamsStore } from "@/data/teams/store"
import { tournamentColorVars } from "@/shared/constants/tournamentColors"
import { getCachedSimResult } from "@/data/tournament/simulationCache"
import { useSimResultExport } from "@/pages/simulation/composables/useSimResultExport"
import ShareImageSheet from "@/features/poster/components/ShareImageSheet.vue"
import SimOddsExport from "@/features/poster/components/SimOddsExport.vue"
import SimOddsPoster from "@/features/poster/components/SimOddsPoster.vue"
import type { ShareImageFormat } from "@/domain/types/tournament"

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const store = useTournamentStore()
const teamsStore = useTeamsStore()

const tournamentId = computed(() => route.params.id as string)
const tournament = computed(() => store.getById(tournamentId.value))
const result = computed(() => getCachedSimResult(tournamentId.value, tournament.value))

const teams = computed(() => teamsStore.teams)

function teamById(id: string) {
  return teams.value.find((t) => t.id === id)
}

function goBack() {
  router.push(`/tournaments/${tournamentId.value}`)
}

const isBracket = computed(
  () => result.value?.format === "bracket" || result.value?.format === "group+bracket"
)
const isLeague = computed(
  () => result.value?.format === "league" || result.value?.format === "swiss"
)
const hasGroups = computed(() => result.value?.hasGroups)
const showTop4 = computed(() => (result.value?.bracketRounds ?? 0) >= 3)

const runs = computed(() => result.value?.runs ?? 0)

/** Same naming as the settings page's format card, so a format reads the same everywhere. */
const formatName = computed(() => {
  const tn = tournament.value
  if (!tn) return ""
  const key =
    tn.format === "group+bracket"
      ? "groupsKo"
      : tn.format === "swiss"
        ? "swiss"
        : tn.format === "custom"
          ? "custom"
          : tn.format === "league"
            ? tn.leaguePlayoff?.enabled
              ? "leagueKo"
              : "league"
            : tn.doubleElim
              ? "doubleElim"
              : "bracket"
  return t(`tournament.create.formats.${key}`)
})

function pct(val: number): string {
  if (!runs.value) return "0.0%"
  return ((val / runs.value) * 100).toFixed(1) + "%"
}

function avg(total: number): string {
  if (!runs.value) return "0.0"
  return (total / runs.value).toFixed(1)
}

function barWidth(val: number, max: number): string {
  if (!max) return "0%"
  return Math.round((val / max) * 100) + "%"
}

const sortedStats = computed(() => {
  if (!result.value) return []
  return [...result.value.teamStats].sort((a, b) => b.wins - a.wins)
})

const maxWins = computed(() => Math.max(...sortedStats.value.map((s) => s.wins), 1))

type SimView = "odds" | "rounds" | "positions" | "finals"
const view = ref<string>("odds")

/** Only the views this run has something to show for. */
const viewOptions = computed(() => {
  const r = result.value
  const options: { value: SimView; label: string }[] = [
    { value: "odds", label: t("tournament.simulationResults.tabs.odds") },
  ]
  if (r?.teamStats.some((s) => s.reach?.length))
    options.push({ value: "rounds", label: t("tournament.simulationResults.tabs.rounds") })
  if (r?.teamStats.some((s) => s.positions?.length))
    options.push({ value: "positions", label: t("tournament.simulationResults.tabs.positions") })
  if (r?.finals?.length)
    options.push({ value: "finals", label: t("tournament.simulationResults.tabs.finals") })
  return options
})

const modeLabel = computed(() =>
  result.value?.fromCurrent
    ? t("tournament.settingsPage.simulation.fromCurrent")
    : t("tournament.settingsPage.simulation.fromScratch")
)

const showShareSheet = ref(false)
const shareFormat = ref<ShareImageFormat | null>(null)
function onShareImage(_kind: unknown, format: ShareImageFormat) {
  showShareSheet.value = false
  shareFormat.value = format
}

const { saveJSON: handleSaveJSON, saveCSV: handleSaveCSV } = useSimResultExport(() => {
  if (!result.value || !tournament.value) return null
  return {
    tournament: tournament.value,
    result: result.value,
    stats: sortedStats.value,
    teamById,
    isBracket: isBracket.value,
    showTop4: showTop4.value,
    hasGroups: !!hasGroups.value,
  }
})
</script>

<template>
  <div class="page">
    <!-- Not found -->
    <template v-if="!result || !tournament">
      <AppPageHeader :title="t('tournament.simulationResults.title')" @back="goBack" />
      <AppCard padding="md">
        <AppEmptyState :icon="BarChart2" :title="t('tournament.simulationResults.noResults')">
          <template #action>
            <AppButton @click="goBack">
              {{ t("tournament.simulationResults.runFirst") }}
            </AppButton>
          </template>
        </AppEmptyState>
      </AppCard>
    </template>

    <template v-else>
      <AppPageHeader
        :title="t('tournament.simulationResults.title')"
        :subtitle="`${tournament.name} · ${t('tournament.simulationResults.season', { n: tournament.season })}`"
        :colors="tournamentColorVars(tournament)"
        @back="goBack"
      />

      <div class="stack">
        <!-- Summary -->
        <AppCard padding="md">
          <dl class="srp-summary">
            <div class="srp-summary-item">
              <dt>{{ t("tournament.simulationResults.format") }}</dt>
              <dd>{{ formatName }}</dd>
            </div>
            <div class="srp-summary-item">
              <dt>{{ t("tournament.simulationResults.teams") }}</dt>
              <dd>{{ result.teamStats.length }}</dd>
            </div>
            <div class="srp-summary-item">
              <dt>{{ t("tournament.simulationResults.simulations") }}</dt>
              <dd>{{ runs.toLocaleString() }}</dd>
            </div>
            <div class="srp-summary-item">
              <dt>{{ t("tournament.simulationResults.mode") }}</dt>
              <dd>{{ modeLabel }}</dd>
            </div>
          </dl>
        </AppCard>

        <AppSubTabBar
          v-if="viewOptions.length > 1"
          v-model="view"
          :options="viewOptions"
          size="sm"
        />

        <SimRoundReachTable
          v-if="view === 'rounds'"
          :stats="sortedStats"
          :runs="runs"
          :team-by-id="teamById"
        />
        <SimPositionsTable
          v-else-if="view === 'positions'"
          :stats="sortedStats"
          :runs="runs"
          :team-by-id="teamById"
        />
        <SimFinalsList
          v-else-if="view === 'finals'"
          :finals="result.finals"
          :runs="runs"
          :team-by-id="teamById"
        />

        <template v-else>
          <!-- Bracket stats table -->
          <AppCard v-if="isBracket" :title="t('tournament.simulationResults.championshipOdds')">
            <AppTable>
              <thead>
                <tr>
                  <th class="col-rank">#</th>
                  <th class="col-team">{{ t("common.team") }}</th>
                  <th class="col-pwr">{{ t("participants.power") }}</th>
                  <th class="col-stat">
                    <AppIcon :icon="Trophy" size="xs" />
                    {{ t("tournament.simulationResults.win") }}
                  </th>
                  <th class="col-stat">
                    <AppIcon :icon="Medal" size="xs" />
                    {{ t("tournament.simulationResults.final") }}
                  </th>
                  <th v-if="showTop4" class="col-stat">
                    <AppIcon :icon="Users" size="xs" />
                    {{ t("tournament.simulationResults.top4") }}
                  </th>
                  <th v-if="hasGroups" class="col-stat">
                    <AppIcon :icon="Users" size="xs" />
                    {{ t("tournament.simulationResults.adv") }}
                  </th>
                  <th class="col-bar">{{ t("tournament.simulationResults.winProbability") }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(s, i) in sortedStats" :key="s.teamId">
                  <td class="col-rank">{{ i + 1 }}</td>
                  <td class="col-team">
                    <TeamBadge v-if="teamById(s.teamId)" :team="teamById(s.teamId)!" :size="14" />
                    <span v-else>{{ s.teamId }}</span>
                  </td>
                  <td class="col-pwr">{{ teamById(s.teamId)?.power ?? "—" }}</td>
                  <td class="col-stat stat-win">{{ pct(s.wins) }}</td>
                  <td class="col-stat">{{ pct(s.runnerUp) }}</td>
                  <td v-if="showTop4" class="col-stat">{{ pct(s.top4) }}</td>
                  <td v-if="hasGroups" class="col-stat">{{ pct(s.groupAdvanced) }}</td>
                  <td class="col-bar">
                    <div class="srp-bar-track">
                      <div
                        class="srp-bar-fill"
                        :style="{
                          width: barWidth(s.wins, maxWins),
                          background: teamById(s.teamId)?.color ?? 'var(--accent)',
                        }"
                      />
                    </div>
                  </td>
                </tr>
              </tbody>
            </AppTable>
          </AppCard>

          <!-- League stats table -->
          <AppCard v-if="isLeague" :title="t('tournament.simulationResults.leagueOdds')">
            <AppTable>
              <thead>
                <tr>
                  <th class="col-rank">#</th>
                  <th class="col-team">{{ t("common.team") }}</th>
                  <th class="col-pwr">{{ t("participants.power") }}</th>
                  <th class="col-stat">
                    <AppIcon :icon="Trophy" size="xs" />
                    {{ t("tournament.simulationResults.titleCol") }}
                  </th>
                  <th class="col-stat">{{ t("tournament.simulationResults.top3") }}</th>
                  <th class="col-stat">{{ t("tournament.simulationResults.avgPts") }}</th>
                  <th class="col-stat">{{ t("tournament.simulationResults.avgGF") }}</th>
                  <th class="col-stat">{{ t("tournament.simulationResults.avgGA") }}</th>
                  <th class="col-bar">{{ t("tournament.simulationResults.titleProbability") }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(s, i) in sortedStats" :key="s.teamId">
                  <td class="col-rank">{{ i + 1 }}</td>
                  <td class="col-team">
                    <TeamBadge v-if="teamById(s.teamId)" :team="teamById(s.teamId)!" :size="14" />
                    <span v-else>{{ s.teamId }}</span>
                  </td>
                  <td class="col-pwr">{{ teamById(s.teamId)?.power ?? "—" }}</td>
                  <td class="col-stat stat-win">{{ pct(s.wins) }}</td>
                  <td class="col-stat">{{ pct(s.topThree) }}</td>
                  <td class="col-stat">{{ avg(s.totalPoints) }}</td>
                  <td class="col-stat">{{ avg(s.totalGF) }}</td>
                  <td class="col-stat">{{ avg(s.totalGA) }}</td>
                  <td class="col-bar">
                    <div class="srp-bar-track">
                      <div
                        class="srp-bar-fill"
                        :style="{
                          width: barWidth(s.wins, maxWins),
                          background: teamById(s.teamId)?.color ?? 'var(--accent)',
                        }"
                      />
                    </div>
                  </td>
                </tr>
              </tbody>
            </AppTable>
          </AppCard>
        </template>

        <!-- Save actions -->
        <div class="srp-actions">
          <AppButton variant="filled" @click="handleSaveJSON">
            <AppIcon :icon="Download" />
            {{ t("tournament.simulationResults.saveJson") }}
          </AppButton>
          <AppButton @click="handleSaveCSV">
            <AppIcon :icon="Download" />
            {{ t("tournament.simulationResults.saveCsv") }}
          </AppButton>
          <AppButton @click="showShareSheet = true">
            <AppIcon :icon="ImageDown" />
            {{ t("tournament.shareImage") }}
          </AppButton>
        </div>
      </div>

      <ShareImageSheet
        v-if="showShareSheet"
        :kinds="['odds']"
        :team-color="teamById(sortedStats[0]?.teamId)?.color"
        @close="showShareSheet = false"
        @create="onShareImage"
      >
        <template #preview="{ format }">
          <SimOddsPoster
            :tournament="tournament"
            :stats="sortedStats"
            :runs="runs"
            :team-by-id="teamById"
            :story="format === 'story'"
          />
        </template>
      </ShareImageSheet>
      <SimOddsExport
        v-if="shareFormat"
        :tournament="tournament"
        :stats="sortedStats"
        :runs="runs"
        :team-by-id="teamById"
        :format="shareFormat"
        @done="shareFormat = null"
      />
    </template>
  </div>
</template>

<style scoped>
/* Summary: label over value, side by side, wrapping on a narrow phone. */
.srp-summary {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-3) var(--sp-5);
  margin: 0;
}
.srp-summary-item {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  min-width: 0;
}
.srp-summary-item dt {
  font-size: var(--fs-xs);
  color: var(--text-muted);
}
.srp-summary-item dd {
  margin: 0;
  font-size: var(--fs-base);
  font-weight: 600;
  color: var(--text);
}

.col-rank {
  width: var(--sp-6);
  text-align: center;
  color: var(--text-muted);
}
.col-team {
  min-width: 130px;
}
.col-pwr {
  text-align: center;
  font-weight: 600;
  color: var(--text-muted);
}
.col-stat {
  text-align: end;
  white-space: nowrap;
}
.col-stat :deep(.icon) {
  vertical-align: middle;
  margin-inline-end: var(--sp-1);
}
.stat-win {
  font-weight: 700;
  color: var(--accent);
}
.col-bar {
  min-width: 100px;
}

.srp-bar-track {
  width: 100%;
  height: var(--sp-2);
  background: var(--bg);
  border-radius: var(--radius-pill);
  overflow: hidden;
}
.srp-bar-fill {
  height: 100%;
  border-radius: var(--radius-pill);
  transition: width var(--dur) var(--ease);
  opacity: 0.85;
}

.srp-actions {
  display: flex;
  gap: var(--sp-2);
  flex-wrap: wrap;
}

@media (max-width: 600px) {
  .col-bar {
    display: none;
  }
}
</style>
