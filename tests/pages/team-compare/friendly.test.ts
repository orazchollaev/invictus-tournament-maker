import { describe, expect, it } from "vitest"
import type { Team } from "@/domain/types/team"
import { playFriendly } from "@/pages/team-compare/utils/friendly"

const home: Team = { id: "a", name: "A", color: "#111111", power: 80 }
const away: Team = { id: "b", name: "B", color: "#222222", power: 70 }
const noSquads = { home: [], away: [] }

describe("playFriendly", () => {
  it("returns a score with a report whose goals match it", () => {
    for (let i = 0; i < 50; i++) {
      const match = playFriendly(home, away, noSquads, { requiresWinner: false, neutral: false })
      const goals = match.result.stats.events.filter((e) =>
        ["goal", "penGoal", "ownGoal"].includes(e.type)
      )
      expect(goals.filter((e) => e.side === "home")).toHaveLength(match.result.home)
      expect(goals.filter((e) => e.side === "away")).toHaveLength(match.result.away)
      expect(match.homeId).toBe("a")
      expect(match.awayId).toBe("b")
    }
  })

  it("always produces a winner when one is required", () => {
    for (let i = 0; i < 200; i++) {
      const { result } = playFriendly(home, away, noSquads, { requiresWinner: true, neutral: true })
      const level = result.home === result.away
      if (level) {
        expect(result.penHome).toBeDefined()
        expect(result.penHome).not.toBe(result.penAway)
        expect(result.stats.shootout?.length).toBeGreaterThan(0)
      }
    }
  })

  it("gives every friendly its own id", () => {
    const a = playFriendly(home, away, noSquads, { requiresWinner: false, neutral: false })
    const b = playFriendly(home, away, noSquads, { requiresWinner: false, neutral: false })
    expect(a.id).not.toBe(b.id)
  })
})
