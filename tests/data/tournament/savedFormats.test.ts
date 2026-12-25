import { describe, expect, it } from "vitest"
import { clonePhaseGraph, FORMAT_TEMPLATES, validatePhaseGraph } from "@/domain"
import { parseSavedFormats } from "@/data/tournament/savedFormats"

const names = { groups: "Groups", league: "League", playoff: "Play-off", knockout: "Knockout" }

describe("parseSavedFormats", () => {
  it("gives every built-in shape back ready to play", () => {
    for (const template of FORMAT_TEMPLATES) {
      const built = template.build(names)
      const saved = {
        id: template.id,
        name: template.id,
        teamCount: built.teamCount,
        ...clonePhaseGraph(built),
      }
      const [back] = parseSavedFormats(JSON.parse(JSON.stringify([saved])))
      expect(validatePhaseGraph(back.phases, back.phaseEdges, back.teamCount)).toEqual([])
      expect(back.phaseEdges).toEqual(saved.phaseEdges)
      expect(back.phases.map((p) => p.config)).toEqual(saved.phases.map((p) => p.config))
    }
  })

  it("drops entries that could not be loaded into the editor", () => {
    expect(parseSavedFormats("nope")).toEqual([])
    expect(
      parseSavedFormats([null, { id: "a", name: "A", teamCount: 8, phases: [{ kind: "?" }] }, {}])
    ).toEqual([])
  })
})
