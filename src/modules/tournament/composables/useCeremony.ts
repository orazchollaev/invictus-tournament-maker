import { shallowRef } from "vue"
import { logEvent } from "@/composables/useAnalytics"
import type { CeremonySetup } from "@/modules/tournament/utils/ceremonyContext"

/** What a ceremony is drawing. */
export type CeremonyAction =
  "playoff" | "season" | "leaguePlayoff" | "swissSeason" | "phase" | "redraw"

export interface Ceremony extends CeremonySetup {
  action: CeremonyAction
  /** Takes the revealed order once the user closes a finished ceremony. */
  onComplete?: (orderedIds: string[]) => void
  /** Repeats last season's draw instead of holding a new one. */
  onUseOldDraw?: () => void
}

/**
 * The one draw ceremony a page can have on screen. Whoever opens it says what
 * happens with the result, so nothing has to remember which draw was running.
 */
export function useCeremony() {
  const ceremony = shallowRef<Ceremony | null>(null)

  function openCeremony(next: Ceremony) {
    ceremony.value = next
    void logEvent("draw_ceremony_viewed", { action: next.action, kind: next.context.kind })
  }

  function cancelCeremony() {
    ceremony.value = null
  }

  function completeCeremony(orderedIds: string[]) {
    const done = ceremony.value
    ceremony.value = null
    done?.onComplete?.(orderedIds)
  }

  function useOldDraw() {
    const done = ceremony.value
    ceremony.value = null
    done?.onUseOldDraw?.()
  }

  return { ceremony, openCeremony, cancelCeremony, completeCeremony, useOldDraw }
}

export type OpenCeremony = (next: Ceremony) => void
