import { ref, shallowRef } from "vue"
import { playoffPhaseDraw, randomSeed, type DrawMode } from "@/domain"
import { useSettingsStore } from "@/modules/settings/store"
import {
  phaseCeremonyContext,
  type CeremonySetup,
} from "@/modules/tournament/utils/ceremonyContext"
import type { CreateTournamentDraft } from "./useCreateTournamentDraft"

/**
 * From the Create button to a tournament: straight away, through a draw by
 * hand, or through the ceremony, as the format and the settings say.
 */
export function useCreateDraw(
  draft: CreateTournamentDraft,
  create: (orderedIds?: string[]) => void
) {
  const settings = useSettingsStore()
  const { format, drawType, selectedTeams, drawRules, entryPhase } = draft

  const showManualDraw = ref(false)
  const ceremony = shallowRef<CeremonySetup | null>(null)

  /**
   * Custom: the ceremony draws the entry phase, since that is the only one
   * whose teams are known before a ball is kicked. Every later phase gets its
   * own draw when the user advances into it.
   */
  function entryPhaseCeremony(): CeremonySetup | null {
    const phase = entryPhase.value
    if (!phase) return null
    const teams = selectedTeams.value
    // A play-off pairs without byes, which the ceremony's bracket draw cannot
    // do — so the phase works out its own pairing and the ceremony reveals it.
    const draw =
      phase.kind === "playoff"
        ? playoffPhaseDraw(
            phase,
            teams.map((tm) => tm.id),
            teams,
            false
          )
        : undefined
    return {
      context: phaseCeremonyContext(phase, teams, drawRules.value ?? undefined),
      pots: draw?.pots,
      plan: draw?.plan,
    }
  }

  function swissCeremony(): CeremonySetup {
    const seed = randomSeed()
    // The fixture is built from the same seed the ceremony shows.
    draft.pendingSwissSeed.value = seed
    return {
      context: {
        kind: "swiss",
        teams: selectedTeams.value,
        drawMode: draft.swissDrawType.value,
        swiss: {
          opponentCount: draft.swissOpponentCount.value,
          potCount: draft.swissDrawType.value === "seeded" ? draft.swissPotCount.value : 1,
          balanceHomeAway: draft.swissBalanceHomeAway.value,
          seed,
        },
      },
    }
  }

  function fieldCeremony(): CeremonySetup {
    const isGroup = format.value === "group+bracket"
    return {
      context: {
        kind: isGroup ? "group" : "bracket",
        teams: selectedTeams.value,
        drawMode: drawType.value as DrawMode,
        groupCount: isGroup ? draft.groupCount.value : undefined,
        drawRules: drawRules.value ?? undefined,
      },
    }
  }

  /** The ceremony this tournament's draw would be shown as; null when nothing is drawn. */
  function nextCeremony(): CeremonySetup | null {
    if (format.value === "league") return null
    // A league entry phase has nothing to reveal — everyone plays everyone.
    if (format.value === "custom")
      return entryPhase.value?.kind === "league" ? null : entryPhaseCeremony()
    return format.value === "swiss" ? swissCeremony() : fieldCeremony()
  }

  function handleCreate() {
    if (!draft.canCreate.value) return
    // Only these two formats can be drawn by hand.
    const drawnFromField = format.value === "bracket" || format.value === "group+bracket"
    if (drawnFromField && drawType.value === "manual") {
      showManualDraw.value = true
      return
    }
    ceremony.value = settings.drawCeremony ? nextCeremony() : null
    if (!ceremony.value) create()
  }

  function onCeremonyComplete(orderedIds: string[]) {
    ceremony.value = null
    create(orderedIds)
  }

  return { showManualDraw, ceremony, handleCreate, onCeremonyComplete }
}
