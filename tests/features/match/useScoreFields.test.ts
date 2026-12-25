// tests/features/match/useScoreFields.test.ts
import { describe, expect, it } from "vitest"
import { effectScope, nextTick, reactive } from "vue"
import { claimWatchedMatch, pendingKey } from "@/domain"
import type { MatchResult, MatchStats } from "@/domain/types/tournament"
import { makeTeams } from "@tests/domain/helpers"
import { useScoreFields } from "@/features/match/composables/useScoreFields"

function setup(over: { result?: MatchResult; requiresWinner?: boolean; matchId?: string } = {}) {
  const [homeTeam, awayTeam] = makeTeams(2)
  const fixture = reactive({ homeTeam, awayTeam, result: null as MatchResult | null, ...over })
  const score = effectScope().run(() => useScoreFields(fixture))!
  return { fixture, score }
}

describe("the shootout", () => {
  it("is asked for once a tie that needs a winner is level", async () => {
    const { score } = setup({ requiresWinner: true })
    expect(score.needsPens.value).toBe(true)
    score.revealPens()
    expect(score.showPens.value).toBe(true)
    // Level on penalties too: nothing to save yet.
    expect(score.pensTied.value).toBe(true)
    score.penHome.value = 4
    expect(score.pensTied.value).toBe(false)
    expect(score.current()).toEqual({ home: 0, away: 0, penHome: 4, penAway: 0 })
  })

  it("goes away again when the score changes", async () => {
    const { score } = setup({ requiresWinner: true })
    score.revealPens()
    score.home.value = 1
    await nextTick()
    score.home.value = 0
    await nextTick()
    expect(score.showPens.value).toBe(false)
  })

  it("is never asked for in a league match", () => {
    const { score } = setup()
    expect(score.needsPens.value).toBe(false)
    expect(score.current()).toEqual({ home: 0, away: 0 })
  })
})

const stats = { events: [] } as unknown as MatchStats

describe("fill", () => {
  it("shows a decided shootout at once and stashes the report", async () => {
    const { score } = setup({ requiresWinner: true, matchId: "m1" })
    const watched = { home: 1, away: 1, penHome: 5, penAway: 4, stats }
    score.fill(watched)
    await nextTick()
    await nextTick()
    expect(score.current()).toEqual({ home: 1, away: 1, penHome: 5, penAway: 4 })
    expect(claimWatchedMatch(pendingKey("m1", 1), score.current())).toEqual(stats)
  })

  it("leaves nothing behind when the roll is walked away from", () => {
    const { score } = setup({ matchId: "m2" })
    score.fill({ home: 2, away: 0, stats })
    score.dropStash()
    expect(claimWatchedMatch(pendingKey("m2", 1), score.current())).toBeUndefined()
  })
})

it("follows the saved result", async () => {
  const { fixture, score } = setup()
  fixture.result = { home: 3, away: 1 }
  await nextTick()
  expect(score.current()).toEqual({ home: 3, away: 1 })
})
