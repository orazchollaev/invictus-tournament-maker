<script setup lang="ts">
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { ChevronLeft, ChevronRight, FastForward } from "@lucide/vue"
import type { Tournament } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import { isGroupFormat } from "@/domain"
import { useSettingsStore } from "@/data/settings/store"
import { useFixtureResults } from "../composables/useFixtureResults"
import { useFixtureRows } from "../composables/useFixtureRows"
import { useGradualSim } from "../composables/useGradualSim"
import { useMatchCalendar } from "../composables/useMatchCalendar"
import { useTeamLookup } from "@/features/teams/composables/useTeamLookup"
import { isManagedMatch } from "@/domain/manager/managerFixtures"
import { AppButton, AppCard, AppIcon, AppLockedPanel, AppSelect } from "@/shared/ui"
import FixtureRow from "./FixtureRow.vue"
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
   * `fixtureRefOf` reads the phase off the match entry's own source.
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
  stageProgress,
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

const isTwoLegged = computed(() => knockoutMatches.value.some((m) => m.leg2Result !== undefined))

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
        class="fp-step"
        :disabled="isFirst"
        :aria-label="t('common.back')"
        @click="goPrev"
      >
        <AppIcon :icon="ChevronLeft" size="md" />
      </AppButton>
      <div class="fp-select">
        <AppSelect v-model="stageModel" pill :options="options">
          <template #value="{ option }">
            {{ option?.label }}
            <bdi v-if="stageProgress.total" class="fp-count">
              {{ stageProgress.played }}/{{ stageProgress.total }}
            </bdi>
          </template>
        </AppSelect>
      </div>
      <AppButton
        icon-only
        class="fp-step"
        :disabled="isLast"
        :aria-label="t('common.next')"
        @click="goNext"
      >
        <AppIcon :icon="ChevronRight" size="md" />
      </AppButton>
      <AppButton
        v-if="!stageLocked && stageReady && !isManagerMode"
        variant="filled"
        class="fp-sim"
        :disabled="stageDone"
        :title="t('tournament.fixtures.simulateStage')"
        @click="simStage"
      >
        <AppIcon :icon="FastForward" size="md" />
        {{ t("matchScore.simulate") }}
      </AppButton>
    </div>

    <div v-if="selectedStage" class="fp-body">
      <template v-if="selectedStage.kind === 'group-week'">
        <div class="fp-grid">
          <AppCard
            v-for="section in groupWeekSections"
            :key="section.groupIdx"
            class="fp-rows"
            :title="section.groupName"
          >
            <template v-for="row in section.rows" :key="row.match.id">
              <FixtureRow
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
          </AppCard>
        </div>
        <div v-if="!groupWeekSections.length" class="empty-inline">
          {{ t("tournament.noFixtures") }}
        </div>
      </template>

      <template v-else-if="selectedStage.kind === 'league'">
        <AppCard class="fp-rows">
          <template v-for="row in leagueRows" :key="row.match.id">
            <FixtureRow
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
        </AppCard>
      </template>

      <template v-else>
        <AppLockedPanel v-if="!stageReady" :text="knockoutLockedMessage" />
        <div v-else-if="!knockoutMatches.length" class="empty-inline">
          {{ t("tournament.noFixtures") }}
        </div>
        <div v-else-if="isTwoLegged" class="fp-grid">
          <div v-for="match in knockoutMatches" :key="match.id" class="fp-tie">
            <FixtureTieCard
              :match="match"
              :teams="teams"
              :locked="stageLocked || rowLocked(match.id)"
              @set-result="results.setTieLeg"
              @clear-result="results.clearTieLeg"
            />
            <FixtureCalendarLine :entry="calendar.get(match.id)" />
          </div>
        </div>
        <AppCard v-else class="fp-rows">
          <template v-for="match in knockoutMatches" :key="match.id">
            <FixtureRow
              :home-team="teamById(match.homeId)"
              :away-team="teamById(match.awayId)"
              :result="match.result"
              :match-id="match.id"
              :locked="stageLocked || rowLocked(match.id)"
              requires-winner
              @save="(h, a, ph, pa) => results.setTie(match, h, a, ph, pa)"
              @clear="results.clearTie(match)"
            />
            <FixtureCalendarLine :entry="calendar.get(match.id)" />
          </template>
        </AppCard>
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

.fp-nav .fp-step {
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 50%;
  background: var(--fill-1);
  color: var(--text);
}
:dir(rtl) .fp-step {
  transform: scaleX(-1);
}
.fp-count {
  margin-inline-start: var(--sp-1);
  color: var(--text-muted);
  font-size: var(--fs-sm);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

/* The tournament's own colour, over the button's accent. */
.fp-nav .fp-sim,
.fp-nav .fp-sim:hover:not(:disabled) {
  height: 44px;
  border-radius: var(--radius-pill);
  border-color: transparent;
  background: var(--t-color);
  color: var(--t-ink);
}

.fp-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(360px, 100%), 1fr));
  align-items: start;
  gap: var(--sp-2);
}
.fp-tie {
  display: grid;
  gap: var(--sp-2);
}

.fp-rows :deep(.fixture ~ .fixture) {
  border-top: 1px solid var(--border-light);
}
.fp-rows :deep(.fx-cal) {
  padding-bottom: var(--sp-2);
}

@media (max-width: 600px) {
  .fp-nav {
    flex-wrap: wrap;
  }
  .fp-nav .fp-sim {
    flex: 1 0 100%;
    justify-content: center;
  }
}
</style>
