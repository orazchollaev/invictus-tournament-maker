// engine/groups.ts
import type { Team } from "../modules/teams/types"
import type {
  Group,
  GroupMatch,
  GroupStanding,
  MatchResult,
  Tiebreaker,
} from "../modules/tournament/types"
import type { GroupHost } from "./hosts"
import { uid } from "./utils"
import { simulateMatch } from "./simulation"
import { fixtureAdjustments } from "./form"
import { getTiebreaker } from "./tableConfig"

function h2hStats(
  ids: Set<string>,
  matches: GroupMatch[],
  winPts = 3,
  drawPts = 1,
  lossPts = 0
): Map<string, { pts: number; gd: number; gf: number }> {
  const stats = new Map<string, { pts: number; gd: number; gf: number }>()
  for (const id of ids) stats.set(id, { pts: 0, gd: 0, gf: 0 })
  for (const m of matches) {
    if (!m.result || !ids.has(m.homeId) || !ids.has(m.awayId)) continue
    const { home, away } = m.result
    const h = stats.get(m.homeId)!
    const a = stats.get(m.awayId)!
    h.gf += home
    h.gd += home - away
    a.gf += away
    a.gd += away - home
    if (home > away) {
      h.pts += winPts
      a.pts += lossPts
    } else if (away > home) {
      a.pts += winPts
      h.pts += lossPts
    } else {
      h.pts += drawPts
      a.pts += drawPts
    }
  }
  return stats
}

function sortStandings(
  standings: GroupStanding[],
  matches: GroupMatch[],
  tiebreaker?: Tiebreaker,
  winPts = 3,
  drawPts = 1,
  lossPts = 0
) {
  standings.sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf)

  if ((tiebreaker ?? getTiebreaker()) !== "head-to-head") return

  sortTiedByHeadToHead(standings, matches, winPts, drawPts, lossPts)
}

/**
 * Re-orders every run of teams level on points by their results against each
 * other. A mini-table that only splits some of them is applied again to the
 * ones still level, among just those teams (the UEFA rule); when it no longer
 * separates anyone, overall goal difference, goals scored and finally the team
 * id decide, so the order never depends on the order rows happened to be in.
 * Shared by group and league tables.
 */
export function sortTiedByHeadToHead(
  standings: GroupStanding[],
  matches: GroupMatch[],
  winPts = 3,
  drawPts = 1,
  lossPts = 0
) {
  let i = 0
  while (i < standings.length) {
    let j = i + 1
    while (j < standings.length && standings[j].pts === standings[i].pts) j++
    if (j - i > 1) {
      const tied = headToHeadOrder(standings.slice(i, j), matches, winPts, drawPts, lossPts)
      standings.splice(i, j - i, ...tied)
    }
    i = j
  }
}

function headToHeadOrder(
  tied: GroupStanding[],
  matches: GroupMatch[],
  winPts: number,
  drawPts: number,
  lossPts: number
): GroupStanding[] {
  const h2h = h2hStats(new Set(tied.map((s) => s.teamId)), matches, winPts, drawPts, lossPts)
  const cmp = (a: GroupStanding, b: GroupStanding) => {
    const ha = h2h.get(a.teamId)!
    const hb = h2h.get(b.teamId)!
    return hb.pts - ha.pts || hb.gd - ha.gd || hb.gf - ha.gf
  }
  const sorted = [...tied].sort(cmp)
  const out: GroupStanding[] = []
  let i = 0
  while (i < sorted.length) {
    let j = i + 1
    while (j < sorted.length && cmp(sorted[i], sorted[j]) === 0) j++
    const level = sorted.slice(i, j)
    if (level.length === 1) out.push(level[0])
    else if (level.length < tied.length) {
      out.push(...headToHeadOrder(level, matches, winPts, drawPts, lossPts))
    } else {
      out.push(
        ...level.sort((a, b) => b.gd - a.gd || b.gf - a.gf || a.teamId.localeCompare(b.teamId))
      )
    }
    i = j
  }
  return out
}

// ─── Round-robin fixture builder (circle method, Berger venues) ─
// Groups matches by round so no team plays twice in the same round.
//
// Venues follow the Berger tables: the fixed team alternates home and away
// round by round, and every other pairing gives home to the same side of the
// circle, so each team alternates too, with at most one home-home or away-away
// pair over a leg. With an odd count the bye is the fixed slot, so whoever
// rests simply breaks the rhythm instead of creating a streak. (Assigning venues
// by index parity only balanced the totals: a team could go 10 rounds away.)
//
// legs=N repeats the rounds N times, reversing venues on every odd leg. Each leg
// starts one round later than the one before, so the turn of a leg neither puts
// a team on three straight homes or aways nor replays a pairing back to back.
export function buildGroupFixture(teamIds: string[], legs = 1): GroupMatch[] {
  const n = teamIds.length
  if (n < 2) return []

  const teams = [...teamIds]
  if (teams.length % 2 !== 0) teams.unshift("") // phantom bye for odd counts
  const size = teams.length
  const fixed = teams[0]
  const rotating = teams.slice(1)

  // One leg of rounds, each a list of [home, away] pairs.
  const rounds: Array<Array<[string, string]>> = []
  for (let r = 0; r < size - 1; r++) {
    const circle = [fixed, ...rotating]
    const round: Array<[string, string]> = []
    for (let i = 0; i < size / 2; i++) {
      const a = circle[i]
      const b = circle[size - 1 - i]
      if (!a || !b) continue
      const aIsHome = i === 0 ? r % 2 === 0 : i % 2 === 1
      round.push(aIsHome ? [a, b] : [b, a])
    }
    rounds.push(round)
    rotating.unshift(rotating.pop()!)
  }

  const matches: GroupMatch[] = []
  for (let leg = 0; leg < legs; leg++) {
    const shift = leg % rounds.length
    for (const round of [...rounds.slice(shift), ...rounds.slice(0, shift)]) {
      for (const [home, away] of round) {
        const [h, a] = leg % 2 === 0 ? [home, away] : [away, home]
        matches.push({ id: uid(), homeId: h, awayId: a, result: null })
      }
    }
  }
  return matches
}

export function recalcStandings(
  group: Group,
  tiebreaker?: Tiebreaker,
  winPts = 3,
  drawPts = 1,
  lossPts = 0,
  pointAdjustments?: Record<string, number>
) {
  group.standings.forEach((s) => {
    s.played = 0
    s.won = 0
    s.drawn = 0
    s.lost = 0
    s.gf = 0
    s.ga = 0
    s.gd = 0
    s.pts = 0
  })

  const byId = new Map(group.standings.map((s) => [s.teamId, s]))

  for (const match of group.matches) {
    if (!match.result) continue
    const { home, away } = match.result
    const hRow = byId.get(match.homeId)
    const aRow = byId.get(match.awayId)
    if (!hRow || !aRow) continue

    hRow.played++
    aRow.played++
    hRow.gf += home
    hRow.ga += away
    aRow.gf += away
    aRow.ga += home
    hRow.gd = hRow.gf - hRow.ga
    aRow.gd = aRow.gf - aRow.ga

    if (home > away) {
      hRow.won++
      hRow.pts += winPts
      aRow.lost++
      aRow.pts += lossPts
    } else if (away > home) {
      aRow.won++
      aRow.pts += winPts
      hRow.lost++
      hRow.pts += lossPts
    } else {
      hRow.drawn++
      hRow.pts += drawPts
      aRow.drawn++
      aRow.pts += drawPts
    }
  }

  if (pointAdjustments) {
    for (const s of group.standings) {
      const adj = pointAdjustments[s.teamId]
      if (adj) s.pts += adj
    }
  }

  sortStandings(group.standings, group.matches, tiebreaker, winPts, drawPts, lossPts)
}

export function setGroupMatchResult(
  tournament: GroupHost,
  groupIdx: number,
  matchIdx: number,
  home: number,
  away: number
) {
  writeGroupMatchResult(tournament, groupIdx, matchIdx, { home, away })
}

/** Back to unplayed — the score modal offers this for a mis-entered result. */
export function clearGroupMatchResult(tournament: GroupHost, groupIdx: number, matchIdx: number) {
  writeGroupMatchResult(tournament, groupIdx, matchIdx, null)
}

function writeGroupMatchResult(
  tournament: GroupHost,
  groupIdx: number,
  matchIdx: number,
  result: MatchResult | null
) {
  const group = tournament.groups![groupIdx]
  group.matches[matchIdx].result = result
  recalcStandings(
    group,
    tournament.tiebreaker,
    tournament.winPoints ?? 3,
    tournament.drawPoints ?? 1,
    tournament.lossPoints ?? 0,
    tournament.teamPointAdjustments
  )
}

export function simulateGroupMatch(
  tournament: GroupHost,
  groupIdx: number,
  matchIdx: number,
  teams: Team[]
) {
  const group = tournament.groups![groupIdx]
  const adjustments = fixtureAdjustments(group.teamIds, group.matches)
  group.matches[matchIdx].result = simulateMatch(
    group.matches[matchIdx] as any,
    teams,
    adjustments,
    tournament.homeAdvantage
  )
  recalcStandings(
    group,
    tournament.tiebreaker,
    tournament.winPoints ?? 3,
    tournament.drawPoints ?? 1,
    tournament.lossPoints ?? 0,
    tournament.teamPointAdjustments
  )
}

export function simulateGroup(tournament: GroupHost, groupIdx: number, teams: Team[]) {
  const group = tournament.groups![groupIdx]
  for (let i = 0; i < group.matches.length; i++) {
    if (!group.matches[i].result) {
      const adjustments = fixtureAdjustments(group.teamIds, group.matches)
      group.matches[i].result = simulateMatch(
        group.matches[i] as any,
        teams,
        adjustments,
        tournament.homeAdvantage
      )
    }
  }
  recalcStandings(
    group,
    tournament.tiebreaker,
    tournament.winPoints ?? 3,
    tournament.drawPoints ?? 1,
    tournament.lossPoints ?? 0,
    tournament.teamPointAdjustments
  )
}

export function simulateAllGroups(tournament: GroupHost, teams: Team[]) {
  if (!tournament.groups) return
  for (let g = 0; g < tournament.groups.length; g++) {
    simulateGroup(tournament, g, teams)
  }
}

export function simulateGroupWeek(tournament: GroupHost, groupIdx: number, teams: Team[]): number {
  const group = tournament.groups![groupIdx]
  const n = group.teamIds.length
  const mpr = Math.floor(n / 2)
  if (mpr < 1) return -1
  const first = group.matches.findIndex((m) => !m.result)
  if (first === -1) return -1
  const roundIdx = Math.floor(first / mpr)
  const start = roundIdx * mpr
  const end = Math.min(start + mpr, group.matches.length)
  const adjustments = fixtureAdjustments(group.teamIds, group.matches)
  for (let i = start; i < end; i++) {
    if (!group.matches[i].result)
      group.matches[i].result = simulateMatch(
        group.matches[i] as any,
        teams,
        adjustments,
        tournament.homeAdvantage
      )
  }
  recalcStandings(
    group,
    tournament.tiebreaker,
    tournament.winPoints ?? 3,
    tournament.drawPoints ?? 1,
    tournament.lossPoints ?? 0,
    tournament.teamPointAdjustments
  )
  return roundIdx
}

export function simulateWeek(tournament: GroupHost, teams: Team[]): number {
  if (!tournament.groups) return -1
  let simulatedRound = -1
  for (const group of tournament.groups) {
    const n = group.teamIds.length
    const matchesPerRound = Math.floor(n / 2)
    if (matchesPerRound < 1) continue
    const firstUnplayed = group.matches.findIndex((m) => !m.result)
    if (firstUnplayed === -1) continue
    const roundIdx = Math.floor(firstUnplayed / matchesPerRound)
    const start = roundIdx * matchesPerRound
    const end = start + matchesPerRound
    const adjustments = fixtureAdjustments(group.teamIds, group.matches)
    for (let i = start; i < Math.min(end, group.matches.length); i++) {
      if (!group.matches[i].result)
        group.matches[i].result = simulateMatch(
          group.matches[i] as any,
          teams,
          adjustments,
          tournament.homeAdvantage
        )
    }
    recalcStandings(
      group,
      tournament.tiebreaker,
      tournament.winPoints ?? 3,
      tournament.drawPoints ?? 1,
      tournament.lossPoints ?? 0,
      tournament.teamPointAdjustments
    )
    simulatedRound = roundIdx
  }
  return simulatedRound
}

export function allGroupsDone(tournament: GroupHost): boolean {
  if (!tournament.groups) return true
  return tournament.groups.every((g) => g.matches.every((m) => m.result !== null))
}

// Returns the best `count` teams at rank `rankIdx` (0-based) across all groups,
// sorted by pts → gd → gf. Used for wildcard / best-runner-up advancement.
export function selectWildcards(
  groups: Group[],
  rankIdx: number,
  count: number,
  teams: Team[]
): { team: Team; fromGroupIdx: number }[] {
  const candidates: { team: Team; pts: number; gd: number; gf: number; fromGroupIdx: number }[] = []
  for (let g = 0; g < groups.length; g++) {
    const s = groups[g].standings[rankIdx]
    if (!s) continue
    const team = teams.find((t) => t.id === s.teamId)
    if (!team) continue
    candidates.push({ team, pts: s.pts, gd: s.gd, gf: s.gf, fromGroupIdx: g })
  }
  candidates.sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf)
  return candidates.slice(0, count).map((c) => ({ team: c.team, fromGroupIdx: c.fromGroupIdx }))
}

// Ranks an arbitrary list of teams by their own group's pts → gd → gf,
// for candidate pools that aren't all at the same standings rank (unlike selectWildcards).
export function rankTeamsByStanding(groups: Group[], candidates: Team[]): Team[] {
  const scored = candidates.map((team) => {
    const g = groups.find((gr) => gr.teamIds.includes(team.id))
    const s = g?.standings.find((st) => st.teamId === team.id)
    return { team, pts: s?.pts ?? 0, gd: s?.gd ?? 0, gf: s?.gf ?? 0 }
  })
  scored.sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf)
  return scored.map((s) => s.team)
}
