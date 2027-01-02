<script setup lang="ts">
import { computed, ref, watch } from "vue"
import { useI18n } from "vue-i18n"
import { AppLockedPanel, AppChips } from "@/shared/ui"
import type { Team } from "@/domain/types/team"
import type { Tournament, TournamentPhase } from "@/domain/types/tournament"
import { phaseTournamentView } from "@/domain/phases/phaseView"
import FixturesPanel from "@/features/fixtures/components/FixturesPanel.vue"
import PhaseLockNote from "./PhaseLockNote.vue"

/**
 * The fixtures, one phase at a time where there are phases: a custom
 * tournament has nothing else, a multi-tier league has its promotion
 * play-offs beside the divisions' own fixtures.
 */
const props = defineProps<{
  tournament: Tournament
  teams: Team[]
  isCustom: boolean
  /** In the order the graph runs. */
  phases: TournamentPhase[]
}>()

const { t } = useI18n()

/** Phases with a fixture to show — a pending one has nothing yet. */
const startedPhases = computed(() => props.phases.filter((p) => p.status !== "pending"))

/** The phase on screen; "" is the tournament's own fixtures. */
const phaseId = ref("")
watch(
  startedPhases,
  (phases) => {
    // Follow the graph forward as phases open up, unless the user has picked
    // one themselves and it is still there.
    if (phases.some((p) => p.id === phaseId.value)) return
    // A multi-tier league's own fixtures stay the default.
    if (!props.isCustom) {
      phaseId.value = ""
      return
    }
    const live = phases.find((p) => p.status !== "done") ?? phases[phases.length - 1]
    phaseId.value = live?.id ?? ""
  },
  { immediate: true }
)

const options = computed(() => [
  ...(props.isCustom ? [] : [{ value: "", label: t("tournament.tabs.league") }]),
  ...startedPhases.value.map((p) => ({ value: p.id, label: p.name })),
])

/** Only the phase whose fixtures are on screen — built here rather than for
 *  every phase at once, so a result in one does not rebuild the others. */
const phaseView = computed(() => {
  const phase = props.tournament.phases?.find((x) => x.id === phaseId.value)
  return phase ? phaseTournamentView(props.tournament, phase) : undefined
})
</script>

<template>
  <div v-if="options.length > 1" class="subtab-row">
    <AppChips v-model="phaseId" class="no-swipe" :options="options" />
  </div>
  <PhaseLockNote v-if="phaseView" :tournament="tournament" :phase-id="phaseId" />
  <FixturesPanel
    v-if="phaseView"
    :key="phaseId"
    :tournament="phaseView"
    :teams="teams"
    :phase-id="phaseId"
  />
  <AppLockedPanel v-else-if="isCustom" :text="t('tournament.phases.notStarted')" />
  <FixturesPanel v-else :tournament="tournament" :teams="teams" />
</template>
