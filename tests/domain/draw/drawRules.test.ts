// tests/domain/draw/drawRules.test.ts
import { describe, expect, it } from "vitest"
import type { Team } from "@/domain/types/team"
import type { DrawRules } from "@/domain/types/tournament"
import {
  applyDrawRules,
  drawGroupsWithRules,
  enforceFirstRound,
  groupRulesFeasible,
  groupSizes,
  groupViolations,
  pairApart,
  pairClashes,
} from "@/domain/draw/drawRules"
import { computeDrawPlan } from "@/domain/draw/drawCeremony"
import { buildBracketRounds } from "@/domain/formats/bracket"
import { createTournament } from "@/domain/formats/tournament"
import { makeRng } from "@/domain/core/utils"
import { makeTeams } from "@tests/domain/helpers"

/** 32 teams: 13 UEFA, 5 CAF, 5 AFC, 4 CONMEBOL, 4 CONCACAF, 1 OFC — a World Cup field. */
function worldCup(): Team[] {
  const confs = [
    ...Array(13).fill("UEFA"),
    ...Array(5).fill("CAF"),
    ...Array(5).fill("AFC"),
    ...Array(4).fill("CONMEBOL"),
    ...Array(4).fill("CONCACAF"),
    "OFC",
  ]
  return makeTeams(32).map((t, i) => ({ ...t, categories: { Confederation: confs[i] } }))
}

/** Eight UEFA sides and eight from elsewhere: room to keep every UEFA tie apart. */
function mixed16(): Team[] {
  const wc = worldCup()
  return [...wc.slice(0, 8), ...wc.slice(13, 21)]
}

const WC_RULES: DrawRules = {
  categoryKey: "Confederation",
  maxPerGroup: 1,
  limits: { UEFA: 2 },
  separateFirstRound: true,
}

function pots(teams: Team[], size: number): string[][] {
  const ids = teams.map((t) => t.id)
  const out: string[][] = []
  for (let i = 0; i < ids.length; i += size) out.push(ids.slice(i, i + size))
  return out
}

describe("drawGroupsWithRules", () => {
  it("draws a World Cup field into eight groups under the confederation caps", () => {
    const teams = worldCup()
    for (let seed = 1; seed <= 25; seed++) {
      const groups = drawGroupsWithRules(pots(teams, 8), 8, WC_RULES, teams, makeRng(seed))
      expect(groups).not.toBeNull()
      expect(groups!.map((g) => g.length)).toEqual(new Array(8).fill(4))
      expect(groupViolations(groups!, WC_RULES, teams)).toBe(0)
      // Every team placed exactly once.
      expect(new Set(groups!.flat()).size).toBe(32)
    }
  })

  it("spreads each pot one team per group", () => {
    const teams = worldCup()
    const p = pots(teams, 8)
    const groups = drawGroupsWithRules(p, 8, WC_RULES, teams, makeRng(3))!
    for (const pot of p) {
      for (const g of groups) expect(g.filter((id) => pot.includes(id))).toHaveLength(1)
    }
  })

  it("follows the engine's uneven group sizes", () => {
    expect(groupSizes(10, 3)).toEqual([4, 3, 3])
    const teams = makeTeams(10)
    const groups = drawGroupsWithRules([teams.map((t) => t.id)], 3, WC_RULES, teams)!
    expect(groups.map((g) => g.length)).toEqual([4, 3, 3])
  })

  it("returns null when the caps cannot be met", () => {
    // Six UEFA sides, two groups, at most two per group.
    const teams = makeTeams(6).map((t) => ({ ...t, categories: { Confederation: "UEFA" } }))
    expect(drawGroupsWithRules([teams.map((t) => t.id)], 2, WC_RULES, teams)).toBeNull()
    expect(
      groupRulesFeasible(
        teams.map((t) => t.id),
        2,
        WC_RULES,
        teams,
        false
      )
    ).toBe(false)
  })
})

describe("pairApart", () => {
  const teams = makeTeams(8).map((t, i) => ({
    ...t,
    categories: { Confederation: i < 4 ? "UEFA" : i < 6 ? "CAF" : "AFC" },
  }))

  it("re-deals away sides so no pair shares a category, keeping every home", () => {
    const pairs: [string, string][] = [
      ["t1", "t2"],
      ["t3", "t4"],
      ["t5", "t6"],
      ["t7", "t8"],
    ]
    const apart = pairApart(pairs, WC_RULES, teams, makeRng(1))!
    expect(apart.map((p) => p[0])).toEqual(["t1", "t3", "t5", "t7"])
    expect(pairClashes(apart, WC_RULES, teams)).toBe(0)
    expect(apart.map((p) => p[1]).sort()).toEqual(["t2", "t4", "t6", "t8"])
  })

  it("leaves clean pairs untouched", () => {
    const pairs: [string, string][] = [
      ["t1", "t5"],
      ["t2", "t7"],
    ]
    expect(pairApart(pairs, WC_RULES, teams)).toEqual(pairs)
  })

  it("returns null when every opponent shares the category", () => {
    const pairs: [string, string][] = [
      ["t1", "t2"],
      ["t3", "t4"],
    ]
    expect(pairApart(pairs, WC_RULES, teams)).toBeNull()
  })
})

describe("applying to a tournament", () => {
  it("redraws a group stage that breaks the caps", () => {
    const teams = worldCup()
    let broken = 0
    for (let i = 0; i < 10; i++) {
      const t = createTournament("WC", teams, { groupCount: 8, qualifiersPerGroup: 2 })
      t.drawRules = WC_RULES
      t.drawType = "random"
      const before = groupViolations(
        t.groups!.map((g) => g.teamIds),
        WC_RULES,
        teams
      )
      const outcome = applyDrawRules(t, teams, makeRng(i + 1))
      if (before) broken++
      expect(outcome).toBe(before ? "redrawn" : "ok")
      expect(
        groupViolations(
          t.groups!.map((g) => g.teamIds),
          WC_RULES,
          teams
        )
      ).toBe(0)
      // Fixtures rebuilt for the new line-ups.
      for (const g of t.groups!) {
        for (const m of g.matches) expect(g.teamIds).toContain(m.homeId)
      }
    }
    expect(broken).toBeGreaterThan(0)
  })

  it("keeps a bracket's first round apart", () => {
    const teams = mixed16()
    const rounds = buildBracketRounds(teams)
    expect(enforceFirstRound(rounds, WC_RULES, teams, makeRng(2))).toBe("redrawn")
    const pairs = rounds[0].matches.map((m) => [m.homeId!, m.awayId!] as [string, string])
    expect(pairClashes(pairs, WC_RULES, teams)).toBe(0)
  })

  it("reports an impossible field and leaves the draw as it was", () => {
    const teams = makeTeams(4).map((t) => ({ ...t, categories: { Confederation: "UEFA" } }))
    const rounds = buildBracketRounds(teams)
    const before = rounds[0].matches.map((m) => m.awayId)
    expect(enforceFirstRound(rounds, WC_RULES, teams)).toBe("impossible")
    expect(rounds[0].matches.map((m) => m.awayId)).toEqual(before)
  })
})

describe("draw ceremony with rules", () => {
  it("reveals a group draw that keeps to the caps", () => {
    const teams = worldCup()
    const plan = computeDrawPlan(
      pots(teams, 8).map((ids, i) => ({ label: `Pot ${i + 1}`, teamIds: ids })),
      { kind: "group", teams, drawMode: "seeded", groupCount: 8, drawRules: WC_RULES },
      makeRng(5)
    )
    expect(plan.rulesIgnored).toBeUndefined()
    // orderedIds[i] lands in group i % 8, as the engine reads it.
    const groups: string[][] = Array.from({ length: 8 }, () => [])
    plan.orderedIds.forEach((id, i) => groups[i % 8].push(id))
    expect(groupViolations(groups, WC_RULES, teams)).toBe(0)
    // The reveal names the same group each team ends up in.
    for (const step of plan.sequence) {
      const g = groups.findIndex((ids) => ids.includes(step.teamId))
      expect(step.targetLabel).toBe(`Group ${String.fromCharCode(65 + g)}`)
    }
  })

  it("flags a draw it had to make without the rules", () => {
    const teams = makeTeams(6).map((t) => ({ ...t, categories: { Confederation: "UEFA" } }))
    const plan = computeDrawPlan(
      [{ label: "Pot", teamIds: teams.map((t) => t.id) }],
      { kind: "group", teams, drawMode: "random", groupCount: 2, drawRules: WC_RULES },
      makeRng(1)
    )
    expect(plan.rulesIgnored).toBe(true)
    expect(plan.orderedIds).toHaveLength(6)
  })

  it("keeps a bracket reveal's first-round ties apart", () => {
    const teams = mixed16()
    const plan = computeDrawPlan(
      [{ label: "Pot", teamIds: teams.map((t) => t.id) }],
      { kind: "bracket", teams, drawMode: "random", drawRules: WC_RULES },
      makeRng(9)
    )
    const pairs: [string, string][] = []
    for (let i = 0; i < plan.orderedIds.length; i += 2)
      pairs.push([plan.orderedIds[i], plan.orderedIds[i + 1]])
    expect(pairClashes(pairs, WC_RULES, teams)).toBe(0)
    expect(plan.sequence.map((s) => s.teamId)).toEqual(plan.orderedIds)
  })
})
