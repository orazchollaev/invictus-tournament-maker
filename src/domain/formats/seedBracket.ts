// domain/formats/seedBracket.ts
//
// Fills the knockout stage from a finished group stage. Four ways to do it
// (PlayoffSeedMode), which differ only in who meets whom; how byes are spread
// and wildcards kept away from their own group is the same for all of them.
import type { Team } from "@/domain/types/team"
import type { PlayoffSeedMode, Tournament } from "@/domain/types/tournament"
import { shuffle } from "@/domain/core/utils"
import { buildBracketRounds, packDirectSlots, spreadByeSlots } from "./bracket"
import { finalizeBracket } from "./doubleElim"
import { rankTeamsByStanding, recalcStandings, selectWildcards } from "./groups"

/** A place in the bracket; null is nobody, which gives the other side a bye. */
type Slot = Team | null
type Halves = [first: Slot[], second: Slot[]]

const teamsIn = (slots: Slot[]) => slots.filter(Boolean) as Team[]
const bracketSizeFor = (teamCount: number) => Math.pow(2, Math.ceil(Math.log2(teamCount)))

export function seedBracketFromGroups(
  tournament: Tournament,
  teams: Team[],
  mode: PlayoffSeedMode = "cross",
  orderedTeamIds?: string[]
) {
  const { groups } = tournament
  if (!groups) return
  for (const group of groups) {
    recalcStandings(
      group,
      tournament.tiebreaker,
      tournament.winPoints ?? 3,
      tournament.drawPoints ?? 1,
      tournament.lossPoints ?? 0,
      tournament.teamPointAdjustments
    )
  }

  const qpg = tournament.qualifiersPerGroup ?? 2
  const wcCount = tournament.wildcardCount ?? 0
  // byGroup[g][p]: the team that finished at rank p (0-based) in group g
  const byGroup: Slot[][] = groups.map((g) =>
    Array.from(
      { length: qpg },
      (_, p) => teams.find((t) => t.id === g.standings[p]?.teamId) ?? null
    )
  )
  const wildcards = wcCount > 0 ? selectWildcards(groups, qpg, wcCount, teams, tournament) : []
  const realCount = teamsIn(byGroup.flat()).length + wildcards.length || 2
  const size = bracketSizeFor(realCount)
  const half = size / 2

  /** Adds each wildcard to the half its own group is not in, while that half has room. */
  function addWildcards([first, second]: Halves): Halves {
    const groupOf = (team: Slot) =>
      team ? groups!.findIndex((g) => g.teamIds.includes(team.id)) : -1
    for (const wc of wildcards) {
      const firstFull = teamsIn(first).length >= half
      const secondFull = teamsIn(second).length >= half
      const inFirst = first.some((t) => groupOf(t) === wc.fromGroupIdx)
      const inSecond = second.some((t) => groupOf(t) === wc.fromGroupIdx)
      if (secondFull || (!firstFull && inSecond && !inFirst)) first.push(wc.team)
      else if (firstFull || (inFirst && !inSecond)) second.push(wc.team)
      // Both halves hold its group, or neither does: the emptier one takes it.
      else if (teamsIn(first).length <= teamsIn(second).length) first.push(wc.team)
      else second.push(wc.team)
    }
    return [first, second]
  }

  /** The strongest finishers of a half first, because the front ones get its byes. */
  const slotsOf = (halfTeams: Team[]) =>
    packHalf(rankTeamsByStanding(groups, halfTeams, tournament), half)

  function slotsFromHalves(halves: Halves): Slot[] {
    const [first, second] = balanceHalves(halves, half)
    return [...slotsOf(first), ...slotsOf(second)]
  }

  function slots(): Slot[] {
    if (mode === "manual" && orderedTeamIds) {
      return packDirectSlots(orderedTeamIds, size - realCount, half, teams)
    }
    if (mode === "random") {
      const all = shuffle([...byGroup.flat(), ...wildcards.map((w) => w.team)])
      return slotsFromHalves(splitInTwo(all))
    }
    if (mode === "no-same-group") {
      return slotsFromHalves(addWildcards(splitInTwo(snakeOrder(byGroup, qpg))))
    }
    // The same packing as a manual draw, so the bracket is exactly the one the
    // draw ceremony reveals.
    const cross = crossPlayoffOrder(tournament, teams)
    if (cross) return packDirectSlots(cross.ids, cross.byeCount, half, teams)
    return slotsFromHalves(addWildcards(crossAdjacentGroups(byGroup, qpg)))
  }

  tournament.rounds = finalizeBracket(buildBracketRounds(slots()), tournament, teams)
  tournament.groupsDone = true
}

function splitInTwo(slots: Slot[]): Halves {
  const mid = Math.ceil(slots.length / 2)
  return [slots.slice(0, mid), slots.slice(mid)]
}

/** By finishing place, with the group order reversed on every other one: keeps a group's teams far apart. */
function snakeOrder(byGroup: Slot[][], qpg: number): Slot[] {
  const order: Slot[] = []
  for (let p = 0; p < qpg; p++) {
    const row = byGroup.map((group) => group[p] ?? null)
    order.push(...(p % 2 === 0 ? row : row.reverse()))
  }
  return order
}

/**
 * Cross seeding for any number of qualifiers but two: rank k of one group meets
 * rank (qpg-1-k) of its neighbour. Groups pair up as (0,1), (2,3), …; one left
 * over has its qualifiers spread over both halves.
 */
function crossAdjacentGroups(byGroup: Slot[][], qpg: number): Halves {
  const first: Slot[] = []
  const second: Slot[] = []
  for (let g = 0; g < byGroup.length; g += 2) {
    const a = byGroup[g]
    const b = byGroup[g + 1]
    if (!b) {
      a.forEach((team, k) => (k % 2 === 0 ? first : second).push(team))
      continue
    }
    for (let k = 0; k < Math.floor(qpg / 2); k++) {
      first.push(a[k], b[qpg - 1 - k])
      second.push(b[k], a[qpg - 1 - k])
    }
    // The middle rank of an odd number has no partner: one to each half.
    if (qpg % 2 === 1) {
      const mid = Math.floor(qpg / 2)
      first.push(a[mid])
      second.push(b[mid])
    }
  }
  return [first, second]
}

/**
 * Each half must hold between half/2 and half real teams: fewer leaves an
 * empty round-1 match (two byes meeting nobody), more overflows the half.
 * Wildcards are pushed last, so moving from the tail moves them first.
 */
function balanceHalves([first, second]: Halves, half: number): [Team[], Team[]] {
  const a = teamsIn(first)
  const b = teamsIn(second)
  const min = Math.ceil(half / 2)
  while ((a.length < min && b.length > min) || b.length > half) a.push(b.pop()!)
  while ((b.length < min && a.length > min) || a.length > half) b.push(a.pop()!)
  return [a, b]
}

/**
 * Lays a half's teams out over its slots. The front teams get the byes, spread
 * over the matches so that two of them do not meet straight away in round two.
 */
function packHalf(halfTeams: Team[], size: number): Slot[] {
  const byes = Math.max(0, size - halfTeams.length)
  const byeTeams = halfTeams.slice(0, byes)
  const rest = halfTeams.slice(byes)
  const byeMatches = new Set(spreadByeSlots(byes, size / 2))
  const slots: Slot[] = []
  for (let match = 0; match < size / 2; match++) {
    if (byeMatches.has(match)) slots.push(byeTeams.shift() ?? null, null)
    else slots.push(rest.shift() ?? null, rest.shift() ?? null)
  }
  return slots
}

// Rotating cross seeding for the common "2 qualifiers per group" case
// (winner + runner-up): group i's winner meets group (i+1)'s runner-up,
// wrapping around — e.g. A1–B2, B1–C2, C1–A2. Returns team ids in a
// bye-front / consecutive-pair layout (`[ ...byeTeams, ...pairedFlat ]`)
// that the "manual" directSlots packing turns into the right bracket.
// Byes go to the strongest group winners. Returns null for any other
// `qualifiersPerGroup` so callers fall back to the legacy adjacent cross.
export function crossPlayoffOrder(
  tournament: Tournament,
  teams: Team[]
): { ids: string[]; byeCount: number } | null {
  const groups = tournament.groups
  if (!groups) return null
  const qpg = tournament.qualifiersPerGroup ?? 2
  if (qpg !== 2) return null // legacy adjacent cross handles other sizes

  const gc = groups.length
  const wcCount = tournament.wildcardCount ?? 0
  const byId = (id?: string) => (id ? (teams.find((t) => t.id === id) ?? null) : null)

  const winners = groups.map((g) => byId(g.standings[0]?.teamId))
  const runners = groups.map((g) => byId(g.standings[1]?.teamId))
  const wildcards =
    wcCount > 0 ? selectWildcards(groups, qpg, wcCount, teams, tournament).map((w) => w.team) : []

  const realCount = [...winners, ...runners, ...wildcards].filter(Boolean).length || 2
  const size = Math.pow(2, Math.ceil(Math.log2(realCount)))
  const byeCount = Math.max(0, size - realCount)

  // Bye recipients: strongest group winners first, then strongest runners-up if more are needed.
  const byeTeams = selectWildcards(groups, 0, Math.min(byeCount, gc), teams, tournament).map(
    (w) => w.team
  )
  if (byeCount > byeTeams.length) {
    byeTeams.push(
      ...selectWildcards(groups, 1, byeCount - byeTeams.length, teams, tournament).map(
        (w) => w.team
      )
    )
  }
  const byeIds = new Set(byeTeams.map((t) => t.id))

  // Rotating cross pairs; teams whose intended partner is on a bye become orphans.
  const paired: Team[] = []
  const orphans: Team[] = []
  for (let g = 0; g < gc; g++) {
    const w = winners[g]
    const r = runners[(g + 1) % gc]
    const wOk = !!w && !byeIds.has(w.id)
    const rOk = !!r && !byeIds.has(r.id)
    if (wOk && rOk) {
      paired.push(w as Team, r as Team)
    } else {
      if (wOk) orphans.push(w as Team)
      if (rOk) orphans.push(r as Team)
    }
  }
  // Wildcards (never byed) join the leftover pool and pair among themselves.
  orphans.push(...wildcards)

  const ids = [...byeTeams, ...paired, ...orphans].map((t) => t.id)
  return { ids, byeCount }
}
