import { describe, expect, it } from "vitest"
import type { LiveTactics } from "@/domain/simulation/liveState"
import { MATCHUP_POWER, matchupPower, tacticalMatchup } from "@/domain/simulation/matchup"
import { FORMATION_LIST, PLAY_STYLES } from "@/domain/simulation/tactics"

const ALL: LiveTactics[] = FORMATION_LIST.flatMap((formation) =>
  PLAY_STYLES.map((style) => ({ formation, style }))
)

describe("tacticalMatchup", () => {
  it("goes round in both circles", () => {
    const play = (formation: LiveTactics["formation"], style: LiveTactics["style"]) => ({
      formation,
      style,
    })
    expect(tacticalMatchup(play("4-3-3", "attacking"), play("4-5-1", "balanced"))).toEqual({
      shape: 1,
      style: 1,
    })
    expect(tacticalMatchup(play("4-5-1", "balanced"), play("5-3-2", "defensive"))).toEqual({
      shape: 1,
      style: 1,
    })
    expect(tacticalMatchup(play("5-3-2", "defensive"), play("4-3-3", "attacking"))).toEqual({
      shape: 1,
      style: 1,
    })
  })

  it("is worth to one side exactly what it costs the other", () => {
    for (const a of ALL) {
      for (const b of ALL) expect(matchupPower(a, b) + matchupPower(b, a)).toBe(0)
    }
  })

  it("has no setup that suits every opponent", () => {
    for (const mine of ALL) {
      expect(Math.min(...ALL.map((theirs) => matchupPower(mine, theirs)))).toBe(-2 * MATCHUP_POWER)
    }
  })
})
