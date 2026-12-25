// tests/domain/formats/redraw.test.ts
import { describe, expect, it } from "vitest"
import type { Round, Tournament } from "@/domain/types/tournament"
import { buildBracketRounds, getWinnerId } from "@/domain/formats/bracket"
import { finalizeBracket } from "@/domain/formats/doubleElim"
import {
  clearKnockoutResult,
  commitKnockoutResult,
  knockoutWinnerId,
  simulateKnockoutAll,
} from "@/domain/formats/knockoutOps"
import { permuteSubtrees, propagateRedraw, roundDecided } from "@/domain/formats/redraw"
import { runMonteCarloSimulations } from "@/domain/simulation/monteCarlo"
import { createTournament } from "@/domain/formats/tournament"
import { makeRng } from "@/domain/core/utils"
import { makeTeams } from "@tests/domain/helpers"

function host(count: number, rounds?: Round[]) {
  const teams = makeTeams(count)
  const built =
    rounds ??
    finalizeBracket(
      buildBracketRounds(teams),
      { redrawRounds: true, knockoutLegMode: "single" },
      []
    )
  return { teams, host: { rounds: built, redrawRounds: true } }
}

/** Home side wins every tie 1-0. */
function playRound(h: { rounds: Round[] }, ri: number, teams: ReturnType<typeof makeTeams>) {
  h.rounds[ri].matches.forEach((m, mi) => {
    if (m.homeId && m.awayId && !m.result)
      commitKnockoutResult(h as never, ri, mi, { home: 1, away: 0 }, teams)
  })
}

describe("permuteSubtrees", () => {
  it("moves whole subtrees so each match keeps the ties that fed it", () => {
    const rounds = buildBracketRounds(makeTeams(16))
    const r0 = rounds[0].matches.map((m) => m.id)
    const r1 = rounds[1].matches.map((m) => m.id)
    expect(permuteSubtrees(rounds, 1, [1, 0, 3, 2])).toBe(true)
    expect(rounds[1].matches.map((m) => m.id)).toEqual([r1[1], r1[0], r1[3], r1[2]])
    expect(rounds[0].matches.map((m) => m.id)).toEqual([
      r0[2],
      r0[3],
      r0[0],
      r0[1],
      r0[6],
      r0[7],
      r0[4],
      r0[5],
    ])
  })
})

describe("propagateRedraw", () => {
  it("leaves the next round empty until the round before is complete", () => {
    const { teams, host: h } = host(8)
    commitKnockoutResult(h as never, 0, 0, { home: 2, away: 0 }, teams)
    expect(h.rounds[1].matches.every((m) => !m.homeId && !m.awayId)).toBe(true)
    expect(h.rounds[1].drawn).toBeUndefined()
  })

  it("draws the next round from the winners once the round is over", () => {
    const { teams, host: h } = host(8)
    playRound(h, 0, teams)
    const winners = h.rounds[0].matches.map((m) => getWinnerId(m)).sort()
    expect(h.rounds[1].drawn).toBe(true)
    const paired = h.rounds[1].matches.flatMap((m) => [m.homeId, m.awayId]).sort()
    expect(paired).toEqual(winners)
    // The tree still holds: match i of round 1 is fed by matches 2i and 2i+1.
    h.rounds[1].matches.forEach((m, i) => {
      expect(m.homeId).toBe(getWinnerId(h.rounds[0].matches[2 * i]))
      expect(m.awayId).toBe(getWinnerId(h.rounds[0].matches[2 * i + 1]))
    })
  })

  it("produces different pairings across draws", () => {
    const seen = new Set<string>()
    for (let seed = 1; seed <= 30; seed++) {
      const rounds = buildBracketRounds(makeTeams(16))
      rounds[0].matches.forEach((m) => (m.result = { home: 1, away: 0 }))
      propagateRedraw(rounds, makeRng(seed))
      seen.add(rounds[1].matches.map((m) => `${m.homeId}-${m.awayId}`).join("|"))
    }
    expect(seen.size).toBeGreaterThan(3)
  })

  it("keeps the draw when a corrected result changes a winner", () => {
    const { teams, host: h } = host(8)
    playRound(h, 0, teams)
    const before = h.rounds[1].matches.map((m) => m.id)
    const first = h.rounds[0].matches[0]
    commitKnockoutResult(h as never, 0, 0, { home: 0, away: 3 }, teams)
    expect(h.rounds[1].matches.map((m) => m.id)).toEqual(before)
    expect(h.rounds[1].matches[0].homeId).toBe(first.awayId)
  })

  it("keeps the draw when a result is cleared and refills it once replayed", () => {
    const { teams, host: h } = host(8)
    playRound(h, 0, teams)
    const pairing = h.rounds[1].matches.map((m) => [m.homeId, m.awayId])
    clearKnockoutResult(h as never, 0, 1, teams)
    expect(h.rounds[1].matches[0].awayId).toBeNull()
    expect(h.rounds[1].matches[0].homeId).toBe(pairing[0][0])
    commitKnockoutResult(h as never, 0, 1, { home: 1, away: 0 }, teams)
    expect(h.rounds[1].matches.map((m) => [m.homeId, m.awayId])).toEqual(pairing)
  })

  it("waits for byes' rounds too and never pairs a bye team early", () => {
    const { teams, host: h } = host(6)
    expect(h.rounds[1].matches.every((m) => !m.homeId && !m.awayId)).toBe(true)
    playRound(h, 0, teams)
    expect(roundDecided(h.rounds[0], true)).toBe(true)
    expect(h.rounds[1].matches.every((m) => m.homeId && m.awayId)).toBe(true)
  })

  it("plays a whole bracket through to a champion", () => {
    const { teams, host: h } = host(16)
    const winner = simulateKnockoutAll(h as never, teams)
    expect(winner).toBeTruthy()
    expect(knockoutWinnerId(h as never)).toBe(winner)
    expect(h.rounds.slice(1).every((r) => r.drawn)).toBe(true)
  })
})

describe("monte carlo with redraws", () => {
  it("simulates a redrawn bracket to a champion every run", async () => {
    const teams = makeTeams(8)
    const t: Tournament = { ...createTournament("Cup", teams), redrawRounds: true }
    const result = await runMonteCarloSimulations(t, teams, 50, () => {}, { cancelled: false })
    const wins = result!.teamStats.reduce((n, s) => n + s.wins, 0)
    expect(wins).toBe(50)
  })
})
