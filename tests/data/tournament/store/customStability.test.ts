// tests/data/tournament/store/customStability.test.ts
//
// Custom formats end to end, through the store: whatever the editor accepts has to
// be playable to a champion, and no phase may hold teams its sources no longer sent.
import { beforeEach, describe, expect, it } from "vitest"
import { createPinia, setActivePinia } from "pinia"
import {
  createPhase,
  createPhaseEdge,
  isPhaseComplete,
  isPhaseGraphValid,
  phaseIntakeSizes,
  playedMatches,
  validatePhaseGraph,
} from "@/domain"
import { makeTeams } from "@tests/domain/helpers"
import { makeRng } from "@/domain/core/utils"
import { useTeamsStore } from "@/data/teams/store"
import type { PhaseEdge, PhaseKind, Tournament, TournamentPhase } from "@/domain/types/tournament"
import { useTournamentStore } from "@/data/tournament/store"

beforeEach(() => setActivePinia(createPinia()))

function start(teamCount: number, phases: TournamentPhase[], phaseEdges: PhaseEdge[]) {
  const teams = useTeamsStore()
  teams.teams = makeTeams(teamCount)
  const store = useTournamentStore()
  const ids = teams.teams.map((t) => t.id)
  const id = store.createCustom("Cup", ids, { phases, phaseEdges })!
  const t = () => store.tournaments.find((x) => x.id === id)!
  const phase = (p: TournamentPhase) => t().phases!.find((x) => x.id === p.id)!
  return { store, id, t, phase }
}

function leagueThenCup(qualifiers = 4) {
  const league = createPhase("league", { name: "League", teamCount: 8 })
  const cup = createPhase("knockout", { name: "Cup", isFinal: true })
  return { league, cup, edge: createPhaseEdge(league.id, cup.id, 1, qualifiers) }
}

function swiss(teamCount: number, opponentCount: number, potCount: number) {
  const phase = createPhase("swiss", { name: "Swiss", teamCount, isFinal: true })
  if (phase.config.kind === "swiss") Object.assign(phase.config.swiss, { opponentCount, potCount })
  return phase
}

describe("a double-elimination phase too small for a losers bracket", () => {
  it("still crowns the winner of its one final", () => {
    const { league, cup, edge } = leagueThenCup(2)
    if (cup.config.kind === "knockout") cup.config.knockout.doubleElim = true
    const { store, id, t } = start(8, [league, cup], [edge])

    store.simulateTournament(id)

    expect(t().winnerId).not.toBeNull()
    expect(store.isTournamentFinished(id)).toBe(true)
  })
})

describe("results a later phase was drawn from", () => {
  function advanced() {
    const { league, cup, edge } = leagueThenCup()
    const s = start(8, [league, cup], [edge])
    s.store.simulateStage(s.id, { kind: "league", phaseId: league.id })
    s.store.advancePhase(s.id, cup.id)
    return { ...s, league, cup }
  }

  it("can still be corrected until the next phase starts", () => {
    const { league, cup, edge } = leagueThenCup()
    const { store, id, phase } = start(8, [league, cup], [edge])
    store.simulateStage(id, { kind: "league", phaseId: league.id })
    store.setResult(
      id,
      { kind: "league", phaseId: league.id, matchdayIdx: 0, matchIdx: 0 },
      { home: 7, away: 0 }
    )
    expect(phase(league).league!.matchdays[0].matches[0].result).toMatchObject({ home: 7, away: 0 })
  })

  it("cannot be changed afterwards", () => {
    const { store, id, phase, league } = advanced()
    const before = JSON.stringify(phase(league))
    store.setResult(
      id,
      { kind: "league", phaseId: league.id, matchdayIdx: 0, matchIdx: 0 },
      { home: 9, away: 0 }
    )
    store.clearResult(id, { kind: "league", phaseId: league.id, matchdayIdx: 0, matchIdx: 1 })
    expect(JSON.stringify(phase(league))).toBe(before)
  })

  it("open again once the later phases are reset, and those take the new table", () => {
    const { store, id, t, phase, league, cup } = advanced()
    store.simulateStage(id, { kind: "knockout", phaseId: cup.id })
    expect(t().winnerId).not.toBeNull()

    expect(store.reopenPhase(id, league.id)).toBe(true)
    expect(phase(cup).status).toBe("pending")
    expect(t().winnerId).toBeNull()

    const last = phase(league).league!.standings.at(-1)!.teamId
    phase(league).league!.matchdays.forEach((md, d) =>
      md.matches.forEach((m, i) => {
        if (m.homeId === last)
          store.setResult(
            id,
            { kind: "league", phaseId: league.id, matchdayIdx: d, matchIdx: i },
            { home: 9, away: 0 }
          )
        if (m.awayId === last)
          store.setResult(
            id,
            { kind: "league", phaseId: league.id, matchdayIdx: d, matchIdx: i },
            { home: 0, away: 9 }
          )
      })
    )
    store.advancePhase(id, cup.id)
    expect(phase(cup).teamIds).toContain(last)
  })

  it("stay locked while a side is managed", () => {
    const { store, id, t, phase, league, cup } = advanced()
    t().manager = { teamId: "nobody", formation: "4-3-3", style: "balanced", startedAt: 0 }
    expect(store.reopenPhase(id, league.id)).toBe(false)
    expect(phase(cup).status).toBe("active")
  })
})

describe("the order matches are read in", () => {
  it("follows the graph, not the order the phases were added in", () => {
    const { league, cup, edge } = leagueThenCup(8)
    const { store, id, t } = start(8, [cup, league], [edge])
    store.simulateTournament(id)
    const kinds = playedMatches(t()).map((e) => e.source.kind)
    expect(kinds[0]).toBe("league")
    expect(kinds.at(-1)).toBe("knockout")
  })
})

describe("Swiss settings that cannot be drawn", () => {
  it("are refused, with the rule they break", () => {
    const codes = (n: number, opponents: number, pots: number) =>
      validatePhaseGraph([swiss(n, opponents, pots)], [], n).map((e) => e.code)
    expect(codes(9, 5, 1)).toEqual(["swiss.oddProduct"])
    expect(codes(10, 4, 4)).toEqual(["swiss.potSizeUneven"])
    expect(codes(36, 8, 4)).toEqual([])
  })

  it("do not stop the next season of a tournament saved with them", () => {
    const { store, id, t } = start(8, [swiss(8, 4, 1)], [])
    store.simulateTournament(id)
    const cfg = t().phases![0].config
    if (cfg.kind === "swiss") cfg.swiss.potCount = 3
    expect(store.newSeason(id)).toBeTruthy()
  })
})

describe("a new season", () => {
  it("draws a Swiss phase again instead of repeating last season's fixture", () => {
    const { store, id, t } = start(36, [swiss(36, 8, 4)], [])
    const pairs = (x: Tournament) =>
      x
        .phases![0].league!.matchdays.flatMap((md) => md.matches.map((m) => m.homeId + m.awayId))
        .sort()
    store.simulateTournament(id)
    const next = store.newSeason(id)!
    expect(pairs(store.tournaments.find((x) => x.id === next)!)).not.toEqual(pairs(t()))
  })

  it("waits for every phase, not only the one that decides the title", () => {
    const { league, cup, edge } = leagueThenCup()
    const consolation = createPhase("knockout", { name: "Consolation" })
    const { store, id, t } = start(
      8,
      [league, cup, consolation],
      [edge, createPhaseEdge(league.id, consolation.id, 5, 8)]
    )
    store.simulateStage(id, { kind: "league", phaseId: league.id })
    store.advancePhase(id, cup.id)
    store.simulateStage(id, { kind: "knockout", phaseId: cup.id })
    expect(t().winnerId).not.toBeNull()
    expect(store.isTournamentFinished(id)).toBe(false)
    expect(store.newSeason(id)).toBeUndefined()

    store.advancePhase(id, consolation.id)
    store.simulateStage(id, { kind: "knockout", phaseId: consolation.id })
    expect(store.isTournamentFinished(id)).toBe(true)
    expect(store.newSeason(id)).toBeTruthy()
  })
})

describe("any graph the editor accepts", () => {
  /** Random phases wired forwards at random; most are invalid and thrown away. */
  function randomGraph(rng: () => number) {
    const int = (n: number) => Math.floor(rng() * n)
    const pick = <T>(list: T[]) => list[int(list.length)]
    const teamCount = 4 + int(37)
    const count = 1 + int(5)
    const phases = Array.from({ length: count }, (_, i) => {
      const last = i === count - 1
      const kinds: PhaseKind[] = last
        ? ["knockout", "league", "swiss"]
        : ["group", "league", "swiss", "playoff", "knockout"]
      const phase = createPhase(pick(kinds), { name: `P${i}`, teamCount, isFinal: last })
      const cfg = phase.config
      if (cfg.kind === "group") {
        cfg.group.groupCount = 1 + int(6)
        cfg.group.qualifiersPerGroup = 1 + int(3)
        cfg.group.wildcardCount = int(3)
      } else if (cfg.kind === "swiss") {
        cfg.swiss.opponentCount = 1 + int(8)
        cfg.swiss.potCount = 1 + int(4)
      } else if (cfg.kind === "playoff") {
        cfg.playoff.roundCount = 1 + int(2)
      } else if (cfg.kind === "knockout") {
        cfg.knockout.doubleElim = rng() < 0.4
        cfg.knockout.hasThirdPlace = rng() < 0.5
        cfg.knockout.redrawRounds = rng() < 0.3
        cfg.knockout.knockoutLegMode = pick(["single", "double"])
      }
      return phase
    })
    const nextRank = phases.map(() => 1)
    const edges = phases.slice(1).map((phase, i) => {
      const from = int(i + 1)
      const size = 2 + int(12)
      const edge = createPhaseEdge(
        phases[from].id,
        phase.id,
        nextRank[from],
        nextRank[from] + size - 1
      )
      if (phases[from].kind === "playoff")
        edge.carries = nextRank[from] === 1 ? "winners" : "losers"
      nextRank[from] += size
      return edge
    })
    return { teamCount, phases, edges }
  }

  it("plays through to a champion with every phase filled, and into a new season", () => {
    const rng = makeRng(20261225)
    let played = 0
    for (let tries = 0; played < 150 && tries < 5000; tries++) {
      const { teamCount, phases, edges } = randomGraph(rng)
      if (!isPhaseGraphValid(phases, edges, teamCount)) continue
      played++
      setActivePinia(createPinia())
      const { store, id, t } = start(teamCount, phases, edges)
      const sizes = phaseIntakeSizes(phases, edges, teamCount)!
      const graph = JSON.stringify({ teamCount, phases: phases.map((p) => p.config), edges })

      store.simulateTournament(id)

      expect(t().winnerId, graph).not.toBeNull()
      for (const phase of t().phases!) {
        expect(isPhaseComplete(phase), graph).toBe(true)
        expect(phase.teamIds.length, graph).toBe(sizes.get(phase.id))
        if (phase.config.kind !== "swiss") continue
        const matches = phase.league!.matchdays.flatMap((md) => md.matches).length
        expect((matches * 2) / phase.teamIds.length, graph).toBe(phase.config.swiss.opponentCount)
      }
      expect(store.newSeason(id), graph).toBeTruthy()
    }
    expect(played).toBe(150)
  })
})
