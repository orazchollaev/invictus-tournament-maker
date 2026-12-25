// tests/domain/phases/formatTemplates.test.ts
//
// Every built-in template must be a graph the custom format can play with
// exactly its own number of teams, and a portable copy must stay valid.
import { describe, expect, it } from "vitest"
import { FORMAT_TEMPLATES } from "@/domain/phases/formatTemplates"
import { validatePhaseGraph } from "@/domain/phases/validateGraph"
import { createCustomTournament } from "@/domain/phases/phaseFactory"
import { makeTeams } from "@tests/domain/helpers"

const NAMES = { groups: "Groups", league: "League", playoff: "Play-off", knockout: "Knockout" }

describe("FORMAT_TEMPLATES", () => {
  for (const tpl of FORMAT_TEMPLATES) {
    it(`${tpl.id} is valid for ${tpl.teamCount} teams and builds a tournament`, () => {
      const f = tpl.build(NAMES)
      expect(f.teamCount).toBe(tpl.teamCount)
      expect(validatePhaseGraph(f.phases, f.phaseEdges, tpl.teamCount)).toEqual([])
      const t = createCustomTournament("x", makeTeams(tpl.teamCount), f)
      expect(t?.phases?.length).toBe(f.phases.length)
    })
  }

  it("has unique ids", () => {
    expect(new Set(FORMAT_TEMPLATES.map((t) => t.id)).size).toBe(FORMAT_TEMPLATES.length)
  })
})
