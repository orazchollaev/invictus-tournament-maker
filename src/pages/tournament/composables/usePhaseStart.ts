import { computed, ref, type ComputedRef } from "vue"
import { phaseEntrantCount, phaseFieldIds } from "@/domain"
import { useSettingsStore } from "@/data/settings/store"
import type { Team } from "@/domain/types/team"
import { useTournamentStore } from "@/data/tournament/store"
import type { Tournament } from "@/domain/types/tournament"
import { phaseStartCeremony } from "@/features/draw/utils/ceremonyContext"
import type { OpenCeremony } from "@/features/draw/composables/useCeremony"

/** Starting the next phase of a custom tournament: its direct entrants, then its draw. */
export function usePhaseStart(
  tournament: ComputedRef<Tournament | undefined>,
  allTeams: ComputedRef<Team[]>,
  openCeremony: OpenCeremony
) {
  const store = useTournamentStore()
  const settings = useSettingsStore()

  /** The phase whose direct entrants are being picked, while the picker is open. */
  const entrantsPhaseId = ref<string | null>(null)
  const entrantsPhase = computed(() =>
    tournament.value?.phases?.find((p) => p.id === entrantsPhaseId.value)
  )

  /**
   * Starting a custom phase is a draw like any other, so it gets the same
   * ceremony the fixed formats do — the whole point of a group stage or a
   * knockout is watching who lands where.
   *
   * A league table has nothing to reveal (everyone plays everyone), so it is
   * seeded straight away; swiss does, and uses its own reveal.
   */
  function startPhase(phaseId: string) {
    const t = tournament.value
    const phase = t?.phases?.find((p) => p.id === phaseId)
    if (!t || !phase) return
    if (settings.drawCeremony && phase.kind !== "league") {
      // The qualifiers plus anyone joining the phase directly, in seeding order.
      const setup = phaseStartCeremony(
        t,
        phase,
        phaseFieldIds(t, phaseId, allTeams.value),
        allTeams.value
      )
      if (setup.context.teams.length >= 2) {
        openCeremony({
          ...setup,
          action: "phase",
          // Swiss reveals its draw but does not derive the fixture from the reveal
          // order — the config's seed already fixed it, so seeding normally is what
          // keeps the animation and the stored fixture in agreement.
          onComplete: (orderedIds) =>
            phase.kind === "swiss"
              ? store.advancePhase(t.id, phaseId)
              : store.advancePhaseManual(t.id, phaseId, orderedIds),
        })
        return
      }
    }
    store.advancePhase(t.id, phaseId)
  }

  /**
   * The header's Advance button for a custom tournament. A phase that takes
   * teams directly asks who they are first — every time, even with last
   * season's pick on hand, since that pick is only the suggestion it opens with.
   */
  function onAdvancePhase(phaseId: string) {
    const phase = tournament.value?.phases?.find((p) => p.id === phaseId)
    if (phase && phaseEntrantCount(phase) > 0) entrantsPhaseId.value = phaseId
    else startPhase(phaseId)
  }

  function onEntrantsConfirm(teamIds: string[]) {
    const t = tournament.value
    const phaseId = entrantsPhaseId.value
    entrantsPhaseId.value = null
    if (!t || !phaseId) return
    if (store.setPhaseEntrants(t.id, phaseId, teamIds)) startPhase(phaseId)
  }

  return { entrantsPhase, entrantsPhaseId, onAdvancePhase, onEntrantsConfirm }
}
