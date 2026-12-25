import { describe, expect, it } from "vitest"
import { ref } from "vue"
import { useCustomPhaseGraph } from "@/features/phases/composables/useCustomPhaseGraph"

function editor() {
  const graph = useCustomPhaseGraph(ref(8))
  const league = graph.addPhase("league", "League")
  const cup = graph.addPhase("knockout", "Cup")
  graph.connect(league.id, cup.id)
  return { graph, league, cup }
}

describe("undo", () => {
  it("takes back one change at a time, down to the empty graph", () => {
    const { graph } = editor()
    graph.undo()
    expect(graph.edges.value).toHaveLength(0)
    graph.undo()
    expect(graph.phases.value.map((p) => p.name)).toEqual(["League"])
    graph.undo()
    expect(graph.phases.value).toHaveLength(0)
    expect(graph.canUndo.value).toBe(false)
  })

  it("brings a removed phase back with its connections", () => {
    const { graph, league } = editor()
    const before = JSON.stringify(graph.toDraft())
    graph.removePhase(league.id)
    graph.undo()
    expect(JSON.stringify(graph.toDraft())).toBe(before)
  })

  it("treats typing a name as one step", () => {
    const { graph, cup } = editor()
    for (const name of ["Cup f", "Cup fi", "Cup fin"]) graph.renamePhase(cup.id, name)
    graph.undo()
    expect(graph.phases.value[1].name).toBe("Cup")
    expect(graph.edges.value).toHaveLength(1)
  })

  it("starts afresh when a graph is loaded", () => {
    const { graph } = editor()
    graph.load(graph.toDraft())
    expect(graph.canUndo.value).toBe(false)
  })
})

describe("duplicatePhase", () => {
  it("copies the settings, not the connections or the final mark", () => {
    const { graph, cup } = editor()
    graph.setFinal(cup.id)
    const source = graph.phases.value[1]
    if (source.config.kind === "knockout") source.config.knockout.hasThirdPlace = true

    const copy = graph.duplicatePhase(cup.id, "Cup 2")!

    expect(copy.id).not.toBe(cup.id)
    expect(copy.isFinal).toBeFalsy()
    expect(copy.config).toEqual(source.config)
    expect(copy.config).not.toBe(source.config)
    expect(graph.edges.value).toHaveLength(1)
  })
})
