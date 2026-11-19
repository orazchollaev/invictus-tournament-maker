import { computed, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useI18n } from "vue-i18n"
import { useTeamsStore } from "@/modules/teams/store"
import { useTournamentStore } from "@/modules/tournament/store"
import type { PlayoffSeedMode } from "@/modules/tournament/types"
import { useSettingsStore } from "@/modules/settings/store"
import { useHaptic } from "@/composables/useHaptic"
import { showAlert } from "@/composables/useDialog"
import { clonePhaseGraph, entryFieldIds, isCustomFormat, validatePhaseGraph } from "@/engine"

export function useTournamentDetail() {
  const { t } = useI18n()
  const route = useRoute()
  const router = useRouter()
  const teamsStore = useTeamsStore()
  const store = useTournamentStore()
  const settings = useSettingsStore()

  const { success: hapticSuccess } = useHaptic()

  const allTeams = computed(() => teamsStore.teams)
  const tournament = computed(() => store.getById(route.params.id as string))
  const winnerTeam = computed(() => allTeams.value.find((t) => t.id === tournament.value?.winnerId))

  /** Other recorded seasons of this same tournament — same name, another id. */
  const seasons = computed(() => {
    if (!tournament.value) return []
    const name = tournament.value.name
    return store.tournaments
      .filter((tour) => tour.name === name)
      .slice()
      .sort((a, b) => a.season - b.season)
      .map((tour) => ({ value: tour.id, label: t("tournament.header.season", { n: tour.season }) }))
  })

  function switchSeason(id: string) {
    if (id !== tournament.value?.id) router.push(`/tournaments/${id}`)
  }

  const dateStr = computed(() => {
    if (!tournament.value) return ""
    return new Date(tournament.value.createdAt).toLocaleDateString()
  })

  function startNewSeason(
    seeded: boolean,
    orderedIds?: string[],
    isHaveThirdPlace?: boolean,
    playoffSeedMode?: PlayoffSeedMode,
    overrideTeamIds?: string[]
  ) {
    const id = store.newSeason(
      route.params.id as string,
      seeded,
      orderedIds,
      undefined,
      isHaveThirdPlace,
      playoffSeedMode,
      overrideTeamIds
    )
    openSeasonOrExplain(id, overrideTeamIds)
  }

  function startNewLeagueSeason(newTeamIds: string[]) {
    const id = store.newSeason(
      route.params.id as string,
      false,
      undefined,
      undefined,
      undefined,
      undefined,
      newTeamIds
    )
    openSeasonOrExplain(id, newTeamIds)
  }

  /**
   * Goes to the new season, or says why there is none. The store returns
   * nothing when it cannot build one — for a custom tournament that means its
   * phase graph no longer validates for the field it would start with — and
   * doing nothing at all on a tap reads as a broken button.
   */
  function openSeasonOrExplain(id: string | undefined, teamIds?: string[]) {
    if (id) {
      // A season that opened with a transfer window shows it straight away.
      const ranTransfers = !!store.tournaments.find((tr) => tr.id === id)?.transfers?.length
      router.push({ path: `/tournaments/${id}`, query: ranTransfers ? { transfers: "1" } : {} })
      return
    }
    const tr = tournament.value
    if (!tr || !isCustomFormat(tr)) return
    const graph = clonePhaseGraph(tr)
    const fieldSize = (teamIds ?? entryFieldIds(tr)).length
    const [first] = validatePhaseGraph(graph.phases, graph.phaseEdges, fieldSize)
    const reason = first ? t(`tournament.phases.errors.${first.code}`, first.params ?? {}) : ""
    void showAlert(t("tournament.phases.newSeasonFailed", { reason }))
  }

  const tournamentId = computed(() => route.params.id as string)

  const hasAnyResults = computed(() => store.hasAnyResults(tournamentId.value))

  async function fireTeamConfetti(color: string) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    // Loaded on the first win, not at launch: most sessions never fire it.
    const { default: confetti } = await import("canvas-confetti")
    const end = Date.now() + 2500

    const frame = () => {
      confetti({
        particleCount: 2,
        angle: 60,
        spread: 20,
        origin: { x: 0, y: 0.6 },
        colors: [color, "#ffffff"],
        zIndex: 9999,
      })

      confetti({
        particleCount: 2,
        angle: 120,
        spread: 20,
        origin: { x: 1, y: 0.6 },
        colors: [color, "#ffffff"],
        zIndex: 9999,
      })

      if (Date.now() < end) requestAnimationFrame(frame)
    }

    frame()
  }

  function playWinnerSound() {
    const audio = new Audio("/sfx/winning-sfx.mp3")
    audio.volume = 0.2
    audio.play().catch(() => {})
  }

  watch(
    [() => route.params.id as string, () => tournament.value?.winnerId],
    ([newId, newWinnerId], [oldId, oldWinnerId]) => {
      if (!newWinnerId) return
      if (newId !== oldId) return
      if (newWinnerId === oldWinnerId) return
      const team = allTeams.value.find((t) => t.id === newWinnerId)
      if (team && settings.confettiOnWin) void fireTeamConfetti(team.color)
      if (team && settings.soundOnWin) playWinnerSound()
      hapticSuccess()
    }
  )

  return {
    store,
    allTeams,
    tournament,
    winnerTeam,
    dateStr,
    seasons,
    switchSeason,
    startNewSeason,
    startNewLeagueSeason,
    hasAnyResults,
  }
}
