import { assignRefs, type RefsOf } from "@/shared/composables/refsOf"
import type {
  GroupConfigPayload,
  KnockoutConfigPayload,
  LeagueConfigPayload,
  SwissConfigPayload,
  VenueConfigPayload,
} from "@/features/format/utils/types"
import type { CreateValues } from "../utils/createValues"

/** Each config modal edits its own draft and only reaches the form through these, on Save. */
export function useCreateConfigHandlers(fields: RefsOf<CreateValues>) {
  const write = (values: Partial<CreateValues>) => assignRefs(fields, values)

  const applyGroupConfig = (payload: GroupConfigPayload) => write(payload)
  const applyLeagueConfig = (payload: LeagueConfigPayload) => write(payload)
  const applyVenueConfig = (payload: VenueConfigPayload) => write(payload)

  function applyKnockoutConfig(payload: KnockoutConfigPayload) {
    const { drawType, groupPlayoffSeedMode, ...rest } = payload
    // A group stage has a draw type of its own.
    if (fields.format.value !== "group+bracket") write({ drawType })
    write({
      ...rest,
      hasThirdPlace: payload.hasThirdPlace && !payload.doubleElim,
      playoffSeedMode: groupPlayoffSeedMode,
    })
  }

  function applySwissConfig(payload: SwissConfigPayload) {
    const { opponentCount, potCount, balanceHomeAway, legMode, ...rest } = payload
    const drawType = payload.drawType === "random" ? "random" : "seeded"
    write({
      ...rest,
      drawType,
      swissDrawType: drawType,
      swissOpponentCount: opponentCount,
      swissPotCount: potCount,
      swissLegMode: legMode,
      swissBalanceHomeAway: balanceHomeAway,
    })
  }

  return {
    applyGroupConfig,
    applyKnockoutConfig,
    applySwissConfig,
    applyLeagueConfig,
    applyVenueConfig,
  }
}
