// tests/domain/phases/customPlayoff.test.ts
//
// The custom format's play-off phase and its direct entrants.
import { describe, expect, it } from "vitest"
import type { Team } from "@/domain/types/team"
import type { Tournament, TournamentPhase } from "@/domain/types/tournament"
import { buildPhase, playoffPhaseDraw, playoffSlotOrder } from "@/domain/phases/buildPhase"
import {
  canAdvanceTo,
  entryFieldIds,
  phaseAwaitsEntrants,
  phaseFieldIds,
  resetPhase,
  seedPhaseFrom,
  setPhaseEntrants,
  isCustomFinished,
  customWinnerId,
} from "@/domain/phases/advance"
import { isPhaseComplete, phaseStandingIds } from "@/domain/phases/qualifiers"
import { phaseIntakeSizes, playoffWinnerCount, inferPlayoffEdgeSets } from "@/domain/phases/graph"
import { recalcPhase } from "@/domain/phases/phaseHosts"
import { validatePhaseGraph } from "@/domain/phases/validateGraph"
import {
  clonePhaseGraph,
  createCustomTournament,
  createPhase,
  createPhaseEdge,
} from "@/domain/phases/phaseFactory"
import { makeTeams } from "@tests/domain/helpers"

function codes(errors: { code: string }[]): string[] {
  return errors.map((e) => e.code)
}

function playoff(name: string, roundCount = 1, legMode: "single" | "double" = "single") {
  return createPhase("playoff", {
    name,
    config: { kind: "playoff", playoff: { roundCount, seedMode: "seeded", legMode } },
  })
}

/** Plays every match of a phase so the stronger side (lower number) always wins. */
function playByPower(phase: TournamentPhase, teams: Team[]) {
  const power = new Map(teams.map((t) => [t.id, t.power]))
  const decide = (homeId: string | null, awayId: string | null) => {
    if (!homeId || !awayId) return null
    return (power.get(homeId) ?? 0) >= (power.get(awayId) ?? 0)
      ? { home: 2, away: 0 }
      : { home: 0, away: 2 }
  }
  for (const md of phase.league?.matchdays ?? []) {
    for (const m of md.matches) m.result = decide(m.homeId, m.awayId)
  }
  for (const group of phase.groups ?? []) {
    for (const m of group.matches) m.result = decide(m.homeId, m.awayId)
  }
  // Round by round, so each round's winners are in place before the next is played.
  phase.rounds?.forEach((round, ri) => {
    round.matches.forEach((m, mi) => {
      m.result = decide(m.homeId, m.awayId)
      if (m.leg2Result !== undefined) m.leg2Result = { home: 0, away: 0 }
      const next = phase.rounds![ri + 1]
      if (!next || !m.result) return
      const winner = m.result.home > m.result.away ? m.homeId : m.awayId
      const slot = next.matches[Math.floor(mi / 2)]
      if (mi % 2 === 0) slot.homeId = winner
      else slot.awayId = winner
    })
  })
  recalcPhase(phase)
}

function phaseOf(t: Tournament, id: string): TournamentPhase {
  return t.phases!.find((p) => p.id === id)!
}

// ─── Pairing ─────────────────────────────────────────────────────

describe("playoffSlotOrder", () => {
  const ids = Array.from({ length: 8 }, (_, i) => `t${i + 1}`)

  it("pairs best with worst over a single round", () => {
    expect(playoffSlotOrder(ids, 1)).toEqual(["t1", "t8", "t2", "t7", "t3", "t6", "t4", "t5"])
  })

  it("over two rounds, gives each path one top seed and keeps it from the other until the end", () => {
    // Two paths of four: seeds dealt in snaking pots, then bracket order inside.
    expect(playoffSlotOrder(ids, 2)).toEqual(["t1", "t8", "t4", "t5", "t2", "t7", "t3", "t6"])
  })
})

// ─── Validation ──────────────────────────────────────────────────

describe("validating a play-off", () => {
  /** 24 teams: 1-8 straight into the last sixteen, 9-24 through the play-off. */
  function ucl() {
    const league = createPhase("league", { name: "League Phase" })
    const po = playoff("Knockout Play-off", 1, "double")
    const cup = createPhase("knockout", { name: "Last 16", isFinal: true })
    const edges = [
      createPhaseEdge(league.id, cup.id, 1, 8),
      createPhaseEdge(league.id, po.id, 9, 24),
      createPhaseEdge(po.id, cup.id, 1, 8),
    ]
    return { league, po, cup, phases: [league, po, cup], edges }
  }

  it("accepts the Champions League shape", () => {
    const { phases, edges, cup, po } = ucl()
    expect(validatePhaseGraph(phases, edges, 24)).toEqual([])
    const sizes = phaseIntakeSizes(phases, edges, 24)!
    expect(sizes.get(po.id)).toBe(16)
    expect(sizes.get(cup.id)).toBe(16)
  })

  it("counts the survivors of every round", () => {
    const po = playoff("P", 2)
    expect(playoffWinnerCount(po, 16)).toBe(4)
  })

  it("rejects a field that does not pair off evenly", () => {
    const league = createPhase("league", { name: "League" })
    const po = playoff("P", 2)
    const cup = createPhase("knockout", { name: "Cup", isFinal: true })
    const edges = [createPhaseEdge(league.id, po.id, 1, 6), createPhaseEdge(po.id, cup.id, 1, 1)]
    expect(codes(validatePhaseGraph([league, po, cup], edges, 8))).toContain("playoffSize")
  })

  it("rejects a hand-typed range that mixes winners with losers", () => {
    const league = createPhase("league", { name: "League" })
    const po = playoff("P")
    const cup = createPhase("knockout", { name: "Cup", isFinal: true })
    // 16 in, 8 survive: places 1-12 would carry four eliminated sides.
    const edges = [createPhaseEdge(league.id, po.id, 1, 16), createPhaseEdge(po.id, cup.id, 1, 12)]
    expect(codes(validatePhaseGraph([league, po, cup], edges, 16))).toContain("playoffMixedRange")
  })

  it("rejects a play-off that sends nobody on, or is marked final", () => {
    const league = createPhase("league", { name: "League" })
    const po = playoff("P")
    const edges = [createPhaseEdge(league.id, po.id, 1, 4)]
    expect(codes(validatePhaseGraph([league, po], edges, 8))).toContain("playoffNoOutput")
    po.isFinal = true
    expect(codes(validatePhaseGraph([league, po], edges, 8))).toContain("playoffIsFinal")
  })
})

// ─── Building and ranking ────────────────────────────────────────

describe("a built play-off", () => {
  it("builds one round of seeded ties, double-legged when asked, with no byes", () => {
    const teams = makeTeams(16)
    const po = playoff("P", 1, "double")
    buildPhase(
      po,
      teams.map((t) => t.id),
      teams
    )
    expect(po.rounds).toHaveLength(1)
    expect(po.rounds![0].name).toBe("Play-off")
    const ties = po.rounds![0].matches
    expect(ties).toHaveLength(8)
    expect([ties[0].homeId, ties[0].awayId]).toEqual(["t1", "t16"])
    expect(ties.every((m) => m.leg2Result === null && m.result === null)).toBe(true)
  })

  it("names its rounds when there is more than one", () => {
    const teams = makeTeams(8)
    const po = playoff("P", 2)
    buildPhase(
      po,
      teams.map((t) => t.id),
      teams
    )
    expect(po.rounds!.map((r) => r.name)).toEqual(["Play-off Round 1", "Play-off Round 2"])
    expect(po.rounds!.map((r) => r.matches.length)).toEqual([4, 2])
  })

  it("ranks the survivors first, each by its own seed, then the beaten sides", () => {
    const teams = makeTeams(16)
    const po = playoff("P")
    buildPhase(
      po,
      teams.map((t) => t.id),
      teams
    )
    playByPower(po, teams)
    // An upset in the first tie: 16th knocks out 1st.
    po.rounds![0].matches[0].result = { home: 0, away: 1 }

    expect(isPhaseComplete(po)).toBe(true)
    expect(phaseStandingIds(po)).toEqual([
      ...["t2", "t3", "t4", "t5", "t6", "t7", "t8", "t16"],
      ...["t1", "t9", "t10", "t11", "t12", "t13", "t14", "t15"],
    ])
  })

  it("draws a ceremony plan that pairs the whole field without byes", () => {
    const teams = makeTeams(24)
    const po = playoff("P")
    const field = teams.map((t) => t.id)
    const { pots, plan } = playoffPhaseDraw(po, field, teams)
    expect(plan.orderedIds).toEqual(playoffSlotOrder(field, 1))
    expect(plan.sequence).toHaveLength(24)
    expect(plan.sequence.some((s) => s.targetLabel.startsWith("BYE"))).toBe(false)
    expect(plan.sequence[23].targetLabel).toBe("Match 12")
    expect(pots.flatMap((p) => p.teamIds).sort()).toEqual([...field].sort())
  })
})

// ─── Through the graph ───────────────────────────────────────────

describe("a play-off inside a tournament", () => {
  it("sends its winners on to join the sides that went straight through", () => {
    const teams = makeTeams(24)
    const league = createPhase("league", { name: "League Phase" })
    const po = playoff("Play-off")
    const cup = createPhase("knockout", { name: "Last 16", isFinal: true })
    const edges = [
      createPhaseEdge(league.id, cup.id, 1, 8),
      createPhaseEdge(league.id, po.id, 9, 24),
      createPhaseEdge(po.id, cup.id, 1, 8),
    ]
    const t = createCustomTournament("UCL", teams, {
      phases: [league, po, cup],
      phaseEdges: edges,
    })!

    playByPower(phaseOf(t, league.id), teams)
    // The last sixteen waits on the play-off as well as on the table.
    expect(canAdvanceTo(t, cup.id)).toBe(false)
    expect(seedPhaseFrom(t, po.id, teams)).toBe(true)
    const poPhase = phaseOf(t, po.id)
    expect(poPhase.teamIds).toHaveLength(16)
    expect(poPhase.rounds![0].matches[0]).toMatchObject({ homeId: "t9", awayId: "t24" })

    playByPower(poPhase, teams)
    expect(seedPhaseFrom(t, cup.id, teams)).toBe(true)
    const cupPhase = phaseOf(t, cup.id)
    expect(cupPhase.teamIds).toEqual([
      ...["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8"],
      ...["t9", "t10", "t11", "t12", "t13", "t14", "t15", "t16"],
    ])
  })

  it("sends only the winners on, however its field size changed after it was wired", () => {
    // The reported bug: the play-off's way out was connected while it was still
    // unwired (so it counted the whole field of 24, i.e. 12 "winners"), and
    // only then fed 9th-24th. A stored range of 1-12 carried four losers on.
    const teams = makeTeams(24)
    const league = createPhase("league", { name: "League Phase" })
    const po = playoff("Play-off")
    const cup = createPhase("knockout", { name: "Last 16", isFinal: true })
    const out = createPhaseEdge(po.id, cup.id, 1, 12)
    out.carries = "winners"
    const edges = [
      createPhaseEdge(league.id, cup.id, 1, 8),
      createPhaseEdge(league.id, po.id, 9, 24),
      out,
    ]
    expect(validatePhaseGraph([league, po, cup], edges, 24)).toEqual([])
    expect(phaseIntakeSizes([league, po, cup], edges, 24)!.get(cup.id)).toBe(16)

    const t = createCustomTournament("UCL", teams, {
      phases: [league, po, cup],
      phaseEdges: edges,
    })!
    playByPower(phaseOf(t, league.id), teams)
    seedPhaseFrom(t, po.id, teams)
    const poPhase = phaseOf(t, po.id)
    playByPower(poPhase, teams)
    const losers = phaseStandingIds(poPhase).slice(8)

    expect(seedPhaseFrom(t, cup.id, teams)).toBe(true)
    const cupIds = phaseOf(t, cup.id).teamIds
    expect(cupIds).toHaveLength(16)
    expect(cupIds.some((id) => losers.includes(id))).toBe(false)
  })

  it("can send its losers to a second competition", () => {
    const teams = makeTeams(16)
    const league = createPhase("league", { name: "Table" })
    const po = playoff("Play-off")
    const cup = createPhase("knockout", { name: "Cup", isFinal: true })
    const plate = createPhase("knockout", { name: "Plate" })
    const edges = [
      createPhaseEdge(league.id, po.id, 1, 16),
      createPhaseEdge(po.id, cup.id, 1, 8),
      createPhaseEdge(po.id, plate.id, 9, 16),
    ]
    expect(validatePhaseGraph([league, po, cup, plate], edges, 16)).toEqual([])
    const t = createCustomTournament("Split", teams, {
      phases: [league, po, cup, plate],
      phaseEdges: edges,
    })!
    playByPower(phaseOf(t, league.id), teams)
    seedPhaseFrom(t, po.id, teams)
    playByPower(phaseOf(t, po.id), teams)
    expect(seedPhaseFrom(t, plate.id, teams)).toBe(true)
    expect([...phaseOf(t, plate.id).teamIds].sort()).toEqual(
      ["t9", "t10", "t11", "t12", "t13", "t14", "t15", "t16"].sort()
    )
  })
})

// ─── Direct entrants ─────────────────────────────────────────────

describe("direct entrants", () => {
  /** Eight teams play a table; its top four meet four teams who join the cup directly. */
  function withEntrants(placement: "top" | "power" | "bottom" = "top") {
    const all = makeTeams(12)
    const field = all.slice(4) // t5..t12 start; t1..t4 are outside the tournament
    const league = createPhase("league", { name: "Qualifying" })
    const cup = createPhase("knockout", { name: "Cup", isFinal: true })
    cup.entrants = { count: 4, placement }
    const edges = [createPhaseEdge(league.id, cup.id, 1, 4)]
    const t = createCustomTournament("Cup", field, { phases: [league, cup], phaseEdges: edges })!
    return { all, field, league, cup, edges, t }
  }

  it("counts toward the phase's intake", () => {
    const { league, cup, edges } = withEntrants()
    expect(phaseIntakeSizes([league, cup], edges, 8)!.get(cup.id)).toBe(8)
    expect(validatePhaseGraph([league, cup], edges, 8)).toEqual([])
  })

  it("are refused on the starting phase", () => {
    const { league, cup, edges } = withEntrants()
    league.entrants = { count: 2, placement: "top" }
    expect(codes(validatePhaseGraph([league, cup], edges, 8))).toContain("entryHasEntrants")
  })

  it("hold the phase back until they are picked, then join the tournament", () => {
    const { all, league, cup, t } = withEntrants()
    playByPower(phaseOf(t, league.id), all)

    expect(canAdvanceTo(t, cup.id)).toBe(true)
    expect(phaseAwaitsEntrants(t, cup.id)).toBe(true)
    expect(seedPhaseFrom(t, cup.id, all)).toBe(false)

    // Wrong number, or a team already playing: refused.
    expect(setPhaseEntrants(t, cup.id, ["t1", "t2", "t3"])).toBe(false)
    expect(setPhaseEntrants(t, cup.id, ["t1", "t2", "t3", "t5"])).toBe(false)
    expect(setPhaseEntrants(t, cup.id, ["t4", "t3", "t2", "t1"])).toBe(true)
    expect(phaseAwaitsEntrants(t, cup.id)).toBe(false)

    expect(seedPhaseFrom(t, cup.id, all)).toBe(true)
    const cupPhase = phaseOf(t, cup.id)
    // Seeded on top, strongest first, ahead of the table's top four.
    expect(cupPhase.teamIds).toEqual(["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8"])
    expect(t.teamIds).toEqual(expect.arrayContaining(["t1", "t2", "t3", "t4"]))
    // The starting field is still the eight who began.
    expect(entryFieldIds(t).sort()).toEqual(
      ["t5", "t6", "t7", "t8", "t9", "t10", "t11", "t12"].sort()
    )
  })

  it("are placed below the qualifiers, or among them by strength, when asked", () => {
    const bottom = withEntrants("bottom")
    playByPower(phaseOf(bottom.t, bottom.league.id), bottom.all)
    setPhaseEntrants(bottom.t, bottom.cup.id, ["t1", "t2", "t3", "t4"])
    expect(phaseFieldIds(bottom.t, bottom.cup.id, bottom.all)).toEqual([
      ...["t5", "t6", "t7", "t8"],
      ...["t1", "t2", "t3", "t4"],
    ])

    const power = withEntrants("power")
    playByPower(phaseOf(power.t, power.league.id), power.all)
    // Two strong and two weak entrants, merged with the qualifiers by strength.
    const everyone = makeTeams(14) // t13, t14 are weaker than everyone else
    expect(setPhaseEntrants(power.t, power.cup.id, ["t1", "t2", "t13", "t14"])).toBe(true)
    expect(phaseFieldIds(power.t, power.cup.id, everyone)).toEqual([
      ...["t1", "t2", "t5", "t6", "t7", "t8", "t13", "t14"],
    ])
  })

  it("leave the tournament again when their phase is reset, but stay as the suggestion", () => {
    const { all, league, cup, t } = withEntrants()
    playByPower(phaseOf(t, league.id), all)
    setPhaseEntrants(t, cup.id, ["t1", "t2", "t3", "t4"])
    seedPhaseFrom(t, cup.id, all)

    resetPhase(phaseOf(t, cup.id), t)
    expect(t.teamIds).not.toContain("t1")
    expect(phaseOf(t, cup.id).entrantIds).toEqual(["t1", "t2", "t3", "t4"])
    expect(phaseOf(t, cup.id).status).toBe("pending")
  })

  it("carry into the next season as the setting and the suggestion", () => {
    const { all, league, cup, t } = withEntrants()
    playByPower(phaseOf(t, league.id), all)
    setPhaseEntrants(t, cup.id, ["t1", "t2", "t3", "t4"])
    seedPhaseFrom(t, cup.id, all)

    const graph = clonePhaseGraph(t)
    const nextCup = graph.phases.find((p) => p.id === cup.id)!
    expect(nextCup.entrants).toEqual({ count: 4, placement: "top" })
    expect(nextCup.entrantIds).toEqual(["t1", "t2", "t3", "t4"])
    expect(nextCup.status).toBe("pending")
  })
})

// ─── Graphs saved before play-off edges named their set ──────────

describe("legacy play-off edges", () => {
  /** League → play-off → knockout, wired the way the first build stored it. */
  function legacy() {
    const league = createPhase("league", { name: "League Phase" })
    const po = playoff("Play-off")
    const cup = createPhase("knockout", { name: "Last 16", isFinal: true })
    const plate = createPhase("knockout", { name: "Plate" })
    const edges = [
      createPhaseEdge(league.id, cup.id, 1, 8),
      createPhaseEdge(league.id, po.id, 9, 24),
      // Stale numbers: measured when the play-off still counted all 24 teams.
      createPhaseEdge(po.id, cup.id, 1, 12),
      createPhaseEdge(po.id, plate.id, 13, 24),
    ]
    return { league, po, cup, plate, phases: [league, po, cup, plate], edges }
  }

  it("are read as the play-off's winners and losers", () => {
    const { phases, edges } = legacy()
    expect(codes(validatePhaseGraph(phases, edges, 24))).toContain("playoffMixedRange")
    expect(inferPlayoffEdgeSets(phases, edges)).toBe(2)
    expect(edges.map((e) => e.carries)).toEqual([undefined, undefined, "winners", "losers"])
    expect(validatePhaseGraph(phases, edges, 24)).toEqual([])
  })

  it("no longer stop a finished tournament from starting its next season", () => {
    const teams = makeTeams(24)
    const { phases, edges, league, po, cup, plate } = legacy()
    inferPlayoffEdgeSets(phases, edges)
    const t = createCustomTournament("UCL", teams, { phases, phaseEdges: edges })!
    playByPower(phaseOf(t, league.id), teams)
    seedPhaseFrom(t, po.id, teams)
    playByPower(phaseOf(t, po.id), teams)
    seedPhaseFrom(t, cup.id, teams)
    seedPhaseFrom(t, plate.id, teams)
    playByPower(phaseOf(t, cup.id), teams)
    playByPower(phaseOf(t, plate.id), teams)
    t.winnerId = customWinnerId(t)
    expect(isCustomFinished(t)).toBe(true)

    // Saved the old way: the edges lose their sets again.
    for (const e of t.phaseEdges!) delete e.carries
    const graph = clonePhaseGraph(t)
    const next = createCustomTournament("UCL", teams, { ...graph, season: 2 })
    expect(next).not.toBeNull()
    expect(next!.phaseEdges!.filter((e) => e.carries).map((e) => e.carries)).toEqual([
      "winners",
      "losers",
    ])
  })
})
