import { describe, expect, it } from "vitest"

interface Full {
  label: string
  type: string
  teams: { id: string; name: string; color: string; flag?: string }[]
  players?: unknown[]
}

const full = import.meta.glob<Full>("@/examples/*.json", { eager: true, import: "default" })
const summaries = import.meta.glob<Record<string, unknown>>("@/examples/*.json", {
  eager: true,
  query: "?summary",
  import: "default",
})

describe("dataset summaries", () => {
  it("has one summary per bundled dataset", () => {
    expect(Object.keys(summaries).sort()).toEqual(Object.keys(full).sort())
  })

  it("carries what the list shows and searches, and nothing heavier", () => {
    for (const [path, data] of Object.entries(full)) {
      const summary = summaries[path]
      expect(summary.label).toBe(data.label)
      expect(summary.type).toBe(data.type)
      expect(summary.teamCount).toBe(data.teams.length)
      expect(summary.hasSquads).toBe((data.players?.length ?? 0) > 0)
      expect(summary.teamNames).toEqual(data.teams.map((team) => team.name))
      expect(summary.preview).toEqual(
        data.teams.slice(0, 3).map(({ id, color, flag }) => ({ id, color, flag }))
      )
      expect(summary).not.toHaveProperty("teams")
      expect(summary).not.toHaveProperty("tournaments")
    }
  })
})
