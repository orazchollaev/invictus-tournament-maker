// engine/formats/groups.ts
import type { Team } from "@/modules/teams/types"
import type {
  Group,
  GroupMatch,
  GroupStanding,
  MatchResult,
  LegacyTiebreaker,
  Tiebreaker,
} from "@/modules/tournament/types"
import type { GroupHost } from "@/engine/core/hosts"
import { uid } from "@/engine/core/utils"
import { simulateMatch } from "@/engine/simulation/simulation"
import { fixtureAdjustments } from "@/engine/simulation/form"
import { getTiebreaker } from "@/engine/core/tableConfig"
import { sortTable } from "@/engine/core/tiebreak"

function sortStandings(
  standings: GroupStanding[],
  matches: GroupMatch[],
  tiebreaker?: Tiebreaker | LegacyTiebreaker,
  winPts = 3,
  drawPts = 1,
  lossPts = 0
) {
  sortTable(standings, matches, tiebreaker ?? getTiebreaker(), { winPts, drawPts, lossPts })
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
  tiebreaker?: Tiebreaker | LegacyTiebreaker,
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

/** Points per result, for taking discarded matches back off a table row. */
export interface GroupScoring {
  winPoints?: number
  drawPoints?: number
  lossPoints?: number
}

export interface ComparableRecord {
  pts: number
  gd: number
  gf: number
}

/**
 * Every team's record for ranking across groups (best thirds, wildcards, the
 * order group winners seed in). When the groups differ in size, results
 * against the bottom team(s) of the larger groups are left out, so every team
 * is measured over the same number of opponents: the FIFA / UEFA rule. With
 * equal groups this is simply each team's standings row.
 */
export function comparableRecords(
  groups: Group[],
  scoring: GroupScoring = {}
): Map<string, ComparableRecord> {
  const win = scoring.winPoints ?? 3
  const draw = scoring.drawPoints ?? 1
  const loss = scoring.lossPoints ?? 0
  const smallest = groups.reduce((min, g) => Math.min(min, g.standings.length), Infinity)
  const out = new Map<string, ComparableRecord>()
  for (const g of groups) {
    const dropped = new Set(g.standings.slice(smallest).map((s) => s.teamId))
    for (const s of g.standings) {
      const rec = { pts: s.pts, gd: s.gd, gf: s.gf }
      if (dropped.size && !dropped.has(s.teamId)) {
        for (const m of g.matches) {
          if (!m.result) continue
          const home = m.homeId === s.teamId
          const away = m.awayId === s.teamId
          if (!(home && dropped.has(m.awayId)) && !(away && dropped.has(m.homeId))) continue
          const scored = home ? m.result.home : m.result.away
          const conceded = home ? m.result.away : m.result.home
          rec.gf -= scored
          rec.gd -= scored - conceded
          rec.pts -= scored > conceded ? win : scored === conceded ? draw : loss
        }
      }
      out.set(s.teamId, rec)
    }
  }
  return out
}

/** Best first by comparable pts → gd → gf. */
export function compareRecords(a: ComparableRecord, b: ComparableRecord): number {
  return b.pts - a.pts || b.gd - a.gd || b.gf - a.gf
}

// Returns the best `count` teams at rank `rankIdx` (0-based) across all groups,
// by comparable pts → gd → gf (see comparableRecords). Used for wildcard /
// best-runner-up advancement.
export function selectWildcards(
  groups: Group[],
  rankIdx: number,
  count: number,
  teams: Team[],
  scoring?: GroupScoring
): { team: Team; fromGroupIdx: number }[] {
  const records = comparableRecords(groups, scoring)
  const candidates: ({ team: Team; fromGroupIdx: number } & ComparableRecord)[] = []
  for (let g = 0; g < groups.length; g++) {
    const s = groups[g].standings[rankIdx]
    if (!s) continue
    const team = teams.find((t) => t.id === s.teamId)
    if (!team) continue
    candidates.push({ team, ...records.get(s.teamId)!, fromGroupIdx: g })
  }
  candidates.sort(compareRecords)
  return candidates.slice(0, count).map((c) => ({ team: c.team, fromGroupIdx: c.fromGroupIdx }))
}

// Ranks an arbitrary list of teams by their comparable group record, for
// candidate pools that aren't all at the same standings rank (unlike selectWildcards).
export function rankTeamsByStanding(
  groups: Group[],
  candidates: Team[],
  scoring?: GroupScoring
): Team[] {
  const records = comparableRecords(groups, scoring)
  const none = { pts: 0, gd: 0, gf: 0 }
  const scored = candidates.map((team) => ({ team, ...(records.get(team.id) ?? none) }))
  scored.sort(compareRecords)
  return scored.map((s) => s.team)
}
