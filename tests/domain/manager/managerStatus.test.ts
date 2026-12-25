import { describe, expect, it } from "vitest"
import { ref } from "vue"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import { makeTeams } from "@tests/domain/helpers"
import { usePlayActions } from "@/data/tournament/store/play"
import { useCreateActions } from "@/data/tournament/store/create"
import { useCrudActions } from "@/data/tournament/store/crud"
import { nextManagedFixture } from "@/domain/manager/managerFixtures"
import { managerStatus } from "@/domain/manager/managerStatus"

function setup(teams: Team[] = makeTeams(8)) {
  const tournaments = ref<Tournament[]>([])
  const active = ref<string | null>(null)
  const getTeams = () => teams
  const crud = {
    ...useCreateActions(tournaments, active, getTeams),
    ...useCrudActions(tournaments, active, getTeams),
  }
  const play = usePlayActions(tournaments, getTeams)
  const ids = teams.map((t) => t.id)
  return { tournaments, crud, play, ids }
}

function manage(t: Tournament, teamId: string) {
  t.manager = { teamId, formation: "4-4-2", style: "balanced", startedAt: 0 }
}

/** Plays the managed side's next knockout tie, won or lost. */
function playOwnTie(
  play: ReturnType<typeof setup>["play"],
  id: string,
  t: Tournament,
  win: boolean
) {
  const entry = nextManagedFixture(t)!
  const src = entry.source as { roundIdx: number }
  const mi = t.rounds[src.roundIdx].matches.findIndex((m) => m.id === entry.match.id)
  const home = entry.homeId === t.manager!.teamId
  const [h, a] = home === win ? [3, 0] : [0, 3]
  play.setResult(
    id,
    { kind: "knockout", roundIdx: src.roundIdx, matchIdx: mi },
    { home: h, away: a }
  )
}

describe("managerStatus", () => {
  it("is null without a manager", () => {
    const { crud, tournaments, ids } = setup()
    crud.create("Cup", ids)
    expect(managerStatus(tournaments.value[0])).toBeNull()
  })

  it("puts a league side at its table position", () => {
    const { crud, tournaments, ids } = setup()
    crud.createLeagueTournament("Liga", ids)
    const t = tournaments.value[0]
    manage(t, "t3")
    const status = managerStatus(t)
    expect(status).toMatchObject({ kind: "table", total: 8 })
    const pos = t.league!.standings.findIndex((s) => s.teamId === "t3") + 1
    expect(status).toMatchObject({ position: pos })
  })

  it("names the knockout round the side is playing in", () => {
    const { crud, tournaments, ids } = setup()
    crud.create("Cup", ids)
    const t = tournaments.value[0]
    manage(t, "t1")
    expect(managerStatus(t)).toEqual({
      kind: "knockout",
      stage: t.rounds[0].name,
      state: "alive",
    })
  })

  it("moves on to the next round after a win", () => {
    const { crud, play, tournaments, ids } = setup()
    const id = crud.create("Cup", ids)!
    const t = tournaments.value[0]
    manage(t, "t1")
    playOwnTie(play, id, t, true)
    expect(managerStatus(t)).toEqual({
      kind: "knockout",
      stage: t.rounds[1].name,
      state: "alive",
    })
  })

  it("says where the side went out", () => {
    const { crud, play, tournaments, ids } = setup()
    const id = crud.create("Cup", ids)!
    const t = tournaments.value[0]
    manage(t, "t1")
    playOwnTie(play, id, t, false)
    expect(managerStatus(t)).toEqual({
      kind: "knockout",
      stage: t.rounds[0].name,
      state: "out",
    })
  })

  it("crowns a winner", () => {
    const { crud, tournaments, ids } = setup()
    crud.create("Cup", ids)
    const t = tournaments.value[0]
    manage(t, "t1")
    t.winnerId = "t1"
    expect(managerStatus(t)).toEqual({ kind: "champion" })
  })

  it("marks a finished group as through or out while the bracket waits on its draw", () => {
    const { crud, play, tournaments, ids } = setup()
    const id = crud.create("Cup", ids, { groupCount: 2 })!
    const t = tournaments.value[0]
    play.simulateStage(id, { kind: "group" })
    const [group] = t.groups!
    const top = group.standings[0].teamId
    const bottom = group.standings[group.standings.length - 1].teamId

    manage(t, top)
    expect(managerStatus(t)).toMatchObject({ kind: "table", position: 1, state: "qualified" })
    manage(t, bottom)
    expect(managerStatus(t)).toMatchObject({ kind: "table", state: "out" })
  })

  it("leaves a group still in play without a verdict", () => {
    const { crud, tournaments, ids } = setup()
    crud.create("Cup", ids, { groupCount: 2 })
    const t = tournaments.value[0]
    manage(t, "t1")
    const status = managerStatus(t)
    expect(status).toMatchObject({ kind: "table" })
    expect(status && "state" in status ? status.state : undefined).toBeUndefined()
  })
})
