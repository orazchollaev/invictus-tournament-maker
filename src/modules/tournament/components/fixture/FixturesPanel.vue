<script setup lang="ts">
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { ChevronLeft, ChevronRight } from "@lucide/vue"
import type { Tournament } from "@/modules/tournament/types"
import type { Team } from "@/modules/teams/types"
import { isGroupFormat } from "@/engine"
import { useSettingsStore } from "@/modules/settings/store"
import { useFixtureResults } from "@/modules/tournament/composables/useFixtureResults"
import { useFixtureRows } from "@/modules/tournament/composables/useFixtureRows"
import { useGradualSim } from "@/modules/tournament/composables/useGradualSim"
import { useMatchCalendar } from "@/modules/tournament/composables/useMatchCalendar"
import { useTeamLookup } from "@/composables/useTeamLookup"
import { isManagedMatch } from "@/modules/tournament/utils/managerFixtures"
import { AppSelect, AppButton, AppIcon } from "@/components/ui"
import { LeagueMatchRow } from "@/modules/tournament/components/league"
import FixtureMatchCard from "./FixtureMatchCard.vue"
import FixtureTieCard from "./FixtureTieCard.vue"
import FixtureCalendarLine from "./FixtureCalendarLine.vue"

const props = defineProps<{
  tournament: Tournament
  teams: Team[]
  /**
   * Set when this panel is showing one phase of a custom tournament. The
   * `tournament` prop is then a phase-scoped view — its containers are the
   * phase's — so every read below is already right and only the writes have to
   * be routed to the phase actions. The manager path needs no branch at all:
   * `setFixtureResult` reads the phase off the match entry's own source.
   */
  phaseId?: string
}>()

const { t } = useI18n()
const settings = useSettingsStore()
const { runSequential } = useGradualSim()
const { teamById } = useTeamLookup(() => props.teams)
const calendar = useMatchCalendar(() => props.tournament)

const {
  selectedIdx,
  selectedStage,
  options,
  isFirst,
  isLast,
  goPrev,
  goNext,
  groupWeekSections,
  leagueRows,
  knockoutMatches,
  stageReady,
  stageLocked,
  stageDone,
} = useFixtureRows(() => props.tournament)
const results = useFixtureResults(props, selectedStage)

const stageModel = computed<string>({
  get: () => String(selectedIdx.value),
  set: (v) => (selectedIdx.value = Number(v)),
})

/**
 * Managing a side means the rest of the grid is the user's to watch, not edit —
 * only the fixture that is actually theirs stays clickable. Whatever a bulk
 * simulation would otherwise play for them gets played automatically once
 * they play their own match; see the store's manager week-sync.
 */
const isManagerMode = computed(() => !!props.tournament.manager)
function rowLocked(matchId: string, leg: 1 | 2 = 1): boolean {
  return isManagerMode.value && !isManagedMatch(props.tournament, matchId, leg)
}

const knockoutLockedMessage = computed(() =>
  t(
    isGroupFormat(props.tournament)
      ? "tournament.locked.bracketNeedsGroups"
      : "tournament.locked.bracketNeedsPlayoff"
  )
)

/**
 * Simulates the stage on screen, match by match when results are revealed
 * gradually. Without that, a group week or a matchday goes through the store's
 * batched action instead: one pass per table rather than one per match, which
 * is the difference between instant and visibly slow on a big tournament.
 */
async function simStage() {
  const stage = selectedStage.value
  if (!stage || stageLocked.value || !stageReady.value) return

  if (stage.kind === "third-place") {
    for (const match of knockoutMatches.value) results.simTie(match)
  } else if (stage.kind === "knockout") {
    await runSequential(
      knockoutMatches.value
        .filter((m) => m.homeId && m.awayId && (!m.result || m.leg2Result === null))
        .map((m) => () => results.simTie(m))
    )
  } else if (stage.kind === "group-week") {
    if (!settings.gradualReveal) results.simGroupWeek()
    else
      await runSequential(
        groupWeekSections.value.flatMap((section) =>
          section.rows
            .filter((r) => !r.match.result)
            .map((r) => () => results.simGroupRow(section.groupIdx, r.mi))
        )
      )
  } else if (!settings.gradualReveal) {
    results.simMatchday()
  } else {
    await runSequential(
      leagueRows.value.filter((r) => !r.match.result).map((r) => () => results.simLeagueRow(r.mi))
    )
  }

  if (settings.autoAdvanceFixtureStage && !isLast.value) goNext()
}
</script>

<template>
  <div class="fp">
    <div class="fp-nav">
      <AppButton
        icon-only
        variant="text"
        size="md"
        :disabled="isFirst"
        :aria-label="t('common.back')"
        @click="goPrev"
      >
        <AppIcon :icon="ChevronLeft" size="md" />
      </AppButton>
      <AppSelect v-model="stageModel" class="fp-select" size="sm" :options="options" />
      <AppButton
        icon-only
        variant="text"
        size="md"
        :disabled="isLast"
        :aria-label="t('common.next')"
        @click="goNext"
      >
        <AppIcon :icon="ChevronRight" size="md" />
      </AppButton>
      <AppButton
        v-if="!stageLocked && stageReady && !isManagerMode"
        variant="tonal"
        :disabled="stageDone"
        :title="t('tournament.fixtures.simulateStage')"
        @click="simStage"
      >
        {{ t("matchScore.simulate") }}
      </AppButton>
    </div>

    <div v-if="selectedStage" class="fp-body">
      <template v-if="selectedStage.kind === 'group-week'">
        <div v-for="section in groupWeekSections" :key="section.groupIdx" class="fp-group-section">
          <div class="fp-group-label">{{ section.groupName }}</div>
          <div class="fp-rows">
            <template v-for="row in section.rows" :key="row.match.id">
              <LeagueMatchRow
                :home-team="teamById(row.match.homeId)"
                :away-team="teamById(row.match.awayId)"
                :result="row.match.result"
                :match-id="row.match.id"
                :label="section.groupName"
                :locked="stageLocked || rowLocked(row.match.id)"
                @save="(h, a) => results.setGroupRow(section.groupIdx, row.mi, h, a)"
                @clear="results.clearGroupRow(section.groupIdx, row.mi)"
              />
              <FixtureCalendarLine :entry="calendar.get(row.match.id)" />
            </template>
          </div>
        </div>
        <div v-if="!groupWeekSections.length" class="empty-inline">
          {{ t("tournament.noFixtures") }}
        </div>
      </template>

      <template v-else-if="selectedStage.kind === 'league'">
        <div class="fp-rows">
          <template v-for="row in leagueRows" :key="row.match.id">
            <LeagueMatchRow
              :home-team="teamById(row.match.homeId)"
              :away-team="teamById(row.match.awayId)"
              :result="row.match.result"
              :match-id="row.match.id"
              :label="selectedStage.label"
              :locked="stageLocked || rowLocked(row.match.id)"
              @save="(h, a) => results.setLeagueRow(row.mi, h, a)"
              @clear="results.clearLeagueRow(row.mi)"
            />
            <FixtureCalendarLine :entry="calendar.get(row.match.id)" />
          </template>
          <div v-if="!leagueRows.length" class="empty-inline">
            {{ t("tournament.noFixtures") }}
          </div>
        </div>
      </template>

      <template v-else>
        <div v-if="!stageReady" class="locked-panel">
          {{ knockoutLockedMessage }}
        </div>
        <div v-else class="fp-rows">
          <template v-for="match in knockoutMatches" :key="match.id">
            <FixtureTieCard
              v-if="match.leg2Result !== undefined"
              :match="match"
              :teams="teams"
              :locked="stageLocked || rowLocked(match.id)"
              @set-result="results.setTieLeg"
              @clear-result="results.clearTieLeg"
            />
            <FixtureMatchCard
              v-else
              :match="match"
              :teams="teams"
              :locked="stageLocked || rowLocked(match.id)"
              @set-result="results.setTie"
              @clear-result="results.clearTie"
            />
            <FixtureCalendarLine :entry="calendar.get(match.id)" />
          </template>
          <div v-if="!knockoutMatches.length" class="empty-inline">
            {{ t("tournament.noFixtures") }}
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.fp {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}

.fp-nav {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

/* Only the select gives up width — the icon buttons keep their square box. */
.fp-nav > .btn {
  flex-shrink: 0;
}

.fp-select {
  flex: 1;
  min-width: 0;
}

.fp-body {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}

.fp-group-section {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
}

.fp-group-label {
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--text-muted);
  padding: 0 var(--sp-1);
}

.fp-rows {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-width: 520px;
  margin: 0 auto;
  width: 100%;
}
</style>
