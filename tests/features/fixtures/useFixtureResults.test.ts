// tests/features/fixtures/useFixtureResults.test.ts
//
// The fixtures panel shows a phase of a custom tournament as a tournament of
// its own. A manager's own row there has to reach the phase it belongs to.
import { beforeEach, describe, expect, it } from "vitest"
import { createPinia, setActivePinia } from "pinia"
import { ref } from "vue"
import { createPhase, createPhaseEdge } from "@/domain"
import { makeTeams } from "@tests/domain/helpers"
import type { PhaseKind } from "@/domain/types/tournament"
import { useTeamsStore } from "@/data/teams/store"
import { useTournamentStore } from "@/data/tournament/store"
import { phaseTournamentView } from "@/domain/phases/phaseView"
import { useFixtureResults } from "@/features/fixtures/composables/useFixtureResults"
import type { FixtureStage } from "@/features/fixtures/composables/useFixtureStages"

function managed(kind: PhaseKind) {
  useTeamsStore().teams = makeTeams(8)
  const store = useTournamentStore()
  const table = createPhase(kind, { name: "Table", teamCount: 8 })
  const cup = createPhase("knockout", { name: "Cup", teamCount: 4, isFinal: true })
  const id = store.createCustom(
    "Custom",
    useTeamsStore().teams.map((t) => t.id),
    { phases: [table, cup], phaseEdges: [createPhaseEdge(table.id, cup.id, 1, 4)] }
  )!
  const tournament = () => store.tournaments.find((t) => t.id === id)!
  const phase = () => tournament().phases![0]
  const first = phase().league?.matchdays[0].matches[0] ?? phase().groups![0].matches[0]
  store.setManagerTeam(id, first.homeId)
  const scope = { tournament: phaseTournamentView(tournament(), phase()), phaseId: phase().id }
  return { phase, scope }
}

beforeEach(() => setActivePinia(createPinia()))

describe("a manager's own row in a phase", () => {
  it("is saved in the league phase it belongs to", () => {
    const { phase, scope } = managed("league")
    const stage = ref({ kind: "league", matchdayIdx: 0, tierIdx: null } as unknown as FixtureStage)
    useFixtureResults(scope, stage).setLeagueRow(0, 2, 1)
    expect(phase().league!.matchdays[0].matches[0].result).toMatchObject({ home: 2, away: 1 })
  })

  it("is saved in the group phase it belongs to", () => {
    const { phase, scope } = managed("group")
    useFixtureResults(scope, ref(undefined)).setGroupRow(0, 0, 2, 1)
    expect(phase().groups![0].matches[0].result).toMatchObject({ home: 2, away: 1 })
  })
})
