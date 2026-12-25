import { describe, expect, it } from "vitest"
import type { PhaseConfig, PhaseGroupConfig } from "@/domain/types/tournament"
import {
  fitGroupConfig,
  phaseConfigDraft,
  savedPhaseConfig,
} from "@/features/phases/utils/phaseConfigDraft"

const points = { winPoints: 3, drawPoints: 1, lossPoints: 0 }
const tiebreaker = ["goalDiff"] as never

const group: PhaseGroupConfig = {
  groupCount: 4,
  qualifiersPerGroup: 2,
  wildcardCount: 2,
  legMode: "single",
  seedMode: "seeded",
  tiebreaker,
  ...points,
}

const save = (config: PhaseConfig, teams: number) =>
  savedPhaseConfig(phaseConfigDraft(config), teams)

describe("fitGroupConfig", () => {
  it("keeps settings the field has room for", () => {
    expect(fitGroupConfig(group, 16)).toEqual(group)
  })

  it("shrinks groups, places and wildcards with the field", () => {
    const fitted = fitGroupConfig({ ...group, wildcardCount: 4 }, 6)
    expect(fitted).toMatchObject({ groupCount: 3, qualifiersPerGroup: 2, wildcardCount: 0 })
  })
})

describe("savedPhaseConfig", () => {
  it("leaves out a league's relegation when nobody goes down", () => {
    const league = { legMode: "single" as const, tiebreaker, ...points }
    const saved = save({ kind: "league", league }, 10)
    expect(saved.kind === "league" && "relegationCount" in saved.league).toBe(false)
  })

  it("always keeps two teams in a league", () => {
    const league = { legMode: "single" as const, relegationCount: 9, tiebreaker, ...points }
    expect(save({ kind: "league", league }, 6)).toMatchObject({ league: { relegationCount: 4 } })
  })

  it("holds a play-off to the rounds its field can play", () => {
    const playoff = { roundCount: 5, seedMode: "random" as const, legMode: "double" as const }
    expect(save({ kind: "playoff", playoff }, 8)).toMatchObject({ playoff: { roundCount: 3 } })
  })

  it("drops what double elimination cannot have, and fills every round's legs", () => {
    const saved = save(
      {
        kind: "knockout",
        knockout: {
          doubleElim: true,
          redrawRounds: true,
          hasThirdPlace: true,
          seedMode: "seeded",
          knockoutLegMode: "double",
          roundLegModes: { r16: "single" },
          finalLegMode: "single",
          thirdPlaceLegMode: "single",
        },
      },
      16
    )
    if (saved.kind !== "knockout") throw new Error("kind changed")
    expect(saved.knockout).toMatchObject({ doubleElim: true, hasThirdPlace: false })
    expect(saved.knockout.redrawRounds).toBeUndefined()
    expect(saved.knockout.roundLegModes).toMatchObject({ r16: "single", semifinal: "double" })
  })

  it("does not write back into the phase it was opened from", () => {
    const config: PhaseConfig = { kind: "group", group: { ...group } }
    const draft = phaseConfigDraft(config)
    if (draft.kind === "group") draft.group.groupCount = 8
    expect(config.group.groupCount).toBe(4)
  })
})
