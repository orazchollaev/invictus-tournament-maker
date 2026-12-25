import { describe, it, expect } from "vitest"
import { ref } from "vue"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import { createTournament } from "@/domain"
import { makeTeams } from "@tests/domain/helpers"
import { usePlayActions } from "@/data/tournament/store/play"
import { useThirdPlaceActions } from "@/data/tournament/store/third-place"

/** An eight-team bracket: quarters, semis, final. */
function bracket(): { t: Tournament; teams: Team[] } {
  const teams = makeTeams(8)
  return { t: createTournament("B", teams) as Tournament, teams }
}

function actionsFor(t: Tournament, teams: Team[]) {
  const tournaments = ref([t])
  return {
    ...usePlayActions(tournaments, () => teams),
    ...useThirdPlaceActions(tournaments),
  }
}

/** Win the whole quarter-final round so the semis have both sides filled. */
function playQuarters(actions: ReturnType<typeof actionsFor>, t: Tournament) {
  for (let m = 0; m < t.rounds[0].matches.length; m++)
    actions.setResult(t.id, { kind: "knockout", roundIdx: 0, matchIdx: m }, { home: 2, away: 0 })
}

describe("results in a bracket", () => {
  it("promotes the winner into the next round", () => {
    const { t, teams } = bracket()
    const actions = actionsFor(t, teams)
    const homeId = t.rounds[0].matches[0].homeId

    actions.setResult(t.id, { kind: "knockout", roundIdx: 0, matchIdx: 0 }, { home: 3, away: 1 })
    expect(t.rounds[1].matches[0].homeId).toBe(homeId)
  })

  it("records the champion once the final is played", () => {
    const { t, teams } = bracket()
    const actions = actionsFor(t, teams)
    playQuarters(actions, t)
    actions.setResult(t.id, { kind: "knockout", roundIdx: 1, matchIdx: 0 }, { home: 1, away: 0 })
    actions.setResult(t.id, { kind: "knockout", roundIdx: 1, matchIdx: 1 }, { home: 1, away: 0 })

    const finalist = t.rounds[2].matches[0].homeId
    actions.setResult(t.id, { kind: "knockout", roundIdx: 2, matchIdx: 0 }, { home: 2, away: 1 })
    expect(t.winnerId).toBe(finalist)
  })

  it("wipes downstream slots when an earlier round is re-entered", () => {
    const { t, teams } = bracket()
    const actions = actionsFor(t, teams)
    playQuarters(actions, t)
    actions.setResult(t.id, { kind: "knockout", roundIdx: 1, matchIdx: 0 }, { home: 1, away: 0 })
    expect(t.rounds[2].matches[0].homeId).not.toBeNull()

    // The other quarter-final now goes the other way.
    actions.setResult(t.id, { kind: "knockout", roundIdx: 0, matchIdx: 1 }, { home: 0, away: 2 })
    expect(t.rounds[2].matches[0].homeId).toBeNull()
    expect(t.rounds[1].matches[0].result).toBeNull()
  })

  it("clears the whole tie, both legs, when leg 1 is re-entered", () => {
    const { t, teams } = bracket()
    const actions = actionsFor(t, teams)
    t.rounds[0].matches[0].leg2Result = null

    actions.setResult(t.id, { kind: "knockout", roundIdx: 0, matchIdx: 0 }, { home: 1, away: 0 })
    actions.setResult(
      t.id,
      { kind: "knockout", roundIdx: 0, matchIdx: 0, leg: 2 },
      { home: 2, away: 0 }
    )
    expect(t.rounds[0].matches[0].leg2Result).not.toBeNull()

    actions.setResult(t.id, { kind: "knockout", roundIdx: 0, matchIdx: 0 }, { home: 0, away: 1 })
    expect(t.rounds[0].matches[0].leg2Result).toBeNull()
  })

  /**
   * A semi-final changing invalidates the third-place tie. Leg 2 has to go
   * with leg 1, or a double-legged match keeps a leg played by the old pair
   * of losers.
   */
  it("drops both legs of the third-place match when a semi-final changes", () => {
    const { t, teams } = bracket()
    const actions = actionsFor(t, teams)
    playQuarters(actions, t)
    actions.toggleThirdPlace(t.id)
    actions.setThirdPlaceLegMode(t.id, "double")
    actions.setResult(t.id, { kind: "knockout", roundIdx: 1, matchIdx: 0 }, { home: 1, away: 0 })
    actions.setResult(t.id, { kind: "knockout", roundIdx: 1, matchIdx: 1 }, { home: 1, away: 0 })

    actions.setResult(t.id, { kind: "third-place" }, { home: 2, away: 1 })
    actions.setResult(t.id, { kind: "third-place", leg: 2 }, { home: 1, away: 1 })
    expect(t.thirdPlaceMatch!.result).not.toBeNull()
    expect(t.thirdPlaceMatch!.leg2Result).not.toBeNull()

    actions.setResult(t.id, { kind: "knockout", roundIdx: 1, matchIdx: 0 }, { home: 0, away: 1 })
    expect(t.thirdPlaceMatch!.result).toBeNull()
    expect(t.thirdPlaceMatch!.leg2Result).toBeNull()
  })

  it("does nothing for an id that is not in the list", () => {
    const { t, teams } = bracket()
    const actions = actionsFor(t, teams)
    const before = JSON.stringify(t)
    actions.setResult("nope", { kind: "knockout", roundIdx: 0, matchIdx: 0 }, { home: 5, away: 0 })
    expect(JSON.stringify(t)).toBe(before)
  })
})

describe("per-tournament power adjustments", () => {
  it("are applied when a knockout tie is simulated", () => {
    const teams = makeTeams(8)
    const t = createTournament("B", teams, { seeded: true }) as Tournament
    const actions = actionsFor(t, teams)
    const mi = t.rounds[0].matches.findIndex((m) => m.homeId === "t1" || m.awayId === "t1")
    const m = t.rounds[0].matches[mi]
    const opponent = teams.find((tm) => tm.id === (m.homeId === "t1" ? m.awayId : m.homeId))!
    // On paper t1 is far stronger; the adjustments turn that around.
    opponent.power = 10
    t.teamPowerAdjustments = { t1: -99, [opponent.id]: 90 }

    let t1Wins = 0
    for (let i = 0; i < 30; i++) {
      actions.clearResult(t.id, { kind: "knockout", roundIdx: 0, matchIdx: mi })
      actions.simulateFixture(t.id, { kind: "knockout", roundIdx: 0, matchIdx: mi })
      if (t.rounds[1].matches[Math.floor(mi / 2)][mi % 2 ? "awayId" : "homeId"] === "t1") t1Wins++
    }
    expect(t1Wins).toBeLessThan(10)
  })
})
