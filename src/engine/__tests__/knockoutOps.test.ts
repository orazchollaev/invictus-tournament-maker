// engine/__tests__/knockoutOps.test.ts
import { describe, expect, it } from "vitest"
import type { KnockoutHost } from "../hosts"
import type { MatchResult } from "@/modules/tournament/types"
import { buildPureBracket, getWinnerId } from "../bracket"
import { commitKnockoutResult, simulateKnockoutAll, simulateThirdPlaceTie } from "../knockoutOps"
import { makeTeams } from "./helpers"

const teams = makeTeams(8)

function playedHost(): KnockoutHost {
  const host = {
    rounds: buildPureBracket(teams, true),
    hasThirdPlace: true,
    thirdPlaceMatch: { id: "tp", homeId: null, awayId: null, result: null },
  } as unknown as KnockoutHost
  simulateKnockoutAll(host, teams, { onFinished: () => simulateThirdPlaceTie(host, teams) })
  return host
}

/** A score for match `m` that the current winner (or the other side) wins 5-0. */
function scoreFor(host: KnockoutHost, mi: number, sameWinner: boolean): MatchResult {
  const m = host.rounds[0].matches[mi]
  const homeWon = getWinnerId(m) === m.homeId
  return homeWon === sameWinner ? { home: 5, away: 0 } : { home: 0, away: 5 }
}

describe("commitKnockoutResult", () => {
  it("clears the third-place tie when an earlier round's winner changes", () => {
    const host = playedHost()
    expect(host.thirdPlaceMatch!.result).not.toBeNull()

    commitKnockoutResult(host, 0, 0, scoreFor(host, 0, false), teams)
    expect(host.rounds[1].matches[0].result).toBeNull()
    expect(host.thirdPlaceMatch!.result).toBeNull()
  })
})
