import { computed } from "vue"
import { DEFAULT_FORMATION, DEFAULT_STYLE, type LiveTactics, type Side } from "@/engine"
import type { MatchResult } from "@/modules/tournament/types"
import { managedUnavailability } from "@/modules/tournament/utils/managerFixtures"
import type { MatchContext, MatchFixture } from "./useMatchContext"

/**
 * One fixture seen by the user as a manager: which side is theirs, and the
 * squads, tactics and eleven the match drawer starts from.
 *
 * When the user is in charge of one of the two sides, the match is theirs to
 * play rather than to roll or to type in.
 */
export function useManagedFixture(
  fixture: MatchFixture & { result: MatchResult | null | undefined; canSimulate?: boolean },
  { tournament, squads }: MatchContext
) {
  const managedSide = computed<Side | null>(() => {
    const teamId = tournament.value?.manager?.teamId
    if (!teamId || fixture.result) return null
    if (fixture.homeTeam?.id === teamId) return "home"
    if (fixture.awayTeam?.id === teamId) return "away"
    return null
  })

  const canManage = computed(
    () =>
      !!fixture.canSimulate &&
      !!fixture.matchId &&
      !!managedSide.value &&
      !!tournament.value?.manager
  )

  /**
   * Both squads as they will actually be available. On the managed side the
   * players serving a one-match ban are out too, so the squad matches exactly
   * what the lineup panel allowed. The other side's discipline is handled
   * elsewhere (discipline.ts's residual power cost), never by naming players.
   */
  const managedSquads = computed(() => {
    const side = managedSide.value
    if (!side || !tournament.value) return squads.value
    const { suspended } = managedUnavailability(tournament.value)
    return { ...squads.value, [side]: squads.value[side].filter((p) => !suspended.has(p.id)) }
  })

  const managedTactics = computed<LiveTactics>(() => {
    const manager = tournament.value?.manager
    return {
      formation: manager?.formation ?? DEFAULT_FORMATION,
      style: manager?.style ?? DEFAULT_STYLE,
    }
  })

  const managedStartingXI = computed(() => tournament.value?.manager?.lineup ?? [])

  return { managedSide, canManage, managedSquads, managedTactics, managedStartingXI }
}
