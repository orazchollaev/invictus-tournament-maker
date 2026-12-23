// engine/season/awards.ts
//
// The end-of-season awards: the team ones every tournament has (best attack,
// best defence, the biggest win, fair play when cards were shown) and, when
// the matches carry player reports, the individual ones — top scorer, best
// player, golden glove — plus a Team of the Tournament in a 4-3-3.
//
// Everything is read off the played fixtures through the match iterator, so
// it works the same for every format, custom phases included, and never needs
// storing: a corrected result changes the awards the next time they are read.
import type { PlayerPosition } from "@/modules/players/types"
import type { Tournament } from "@/modules/tournament/types"
import { playedMatches } from "@/engine/core/matchIterator"
import { statsOf } from "@/engine/events/packStats"
import { FORMATIONS } from "@/engine/simulation/tactics"

export interface TeamAward {
  teamId: string
  /** What the award is for: goals scored, conceded per match, fair-play points per match. */
  value: number
  played: number
}

export interface FairPlayAward extends TeamAward {
  yellow: number
  red: number
}

export interface BiggestWinAward {
  winnerId: string
  loserId: string
  winnerGoals: number
  loserGoals: number
}

export interface PlayerAward {
  playerId: string
  teamId: string
  position: PlayerPosition
  /** Goals, mean rating or clean sheets, by award. */
  value: number
  apps: number
  goals: number
  assists: number
}

export interface TeamOfTournamentSlot {
  position: PlayerPosition
  playerId: string
  teamId: string
  rating: number
}

export interface TournamentAwards {
  championId: string | null
  bestAttack?: TeamAward
  bestDefence?: TeamAward
  biggestWin?: BiggestWinAward
  fairPlay?: FairPlayAward
  topScorer?: PlayerAward
  bestPlayer?: PlayerAward
  goldenGlove?: PlayerAward
  /** 4-3-3, goalkeeper first; positions with too few candidates stay short. */
  teamOfTournament?: TeamOfTournamentSlot[]
}

/** Fair-play points: a yellow is one, a red three. Fewest per match wins. */
const YELLOW_POINTS = 1
const RED_POINTS = 3
export const TOT_FORMATION = "4-3-3" as const

interface TeamTally {
  teamId: string
  played: number
  gf: number
  ga: number
  yellow: number
  red: number
}

interface PlayerTally {
  playerId: string
  teamId: string
  position: PlayerPosition
  apps: number
  goals: number
  assists: number
  cleanSheets: number
  ratingSum: number
}

/** At least half as many matches as the busiest side: a team out in round one is no "best defence". */
function regulars<T extends { played?: number; apps?: number }>(
  rows: T[],
  count: (r: T) => number
) {
  const most = Math.max(0, ...rows.map(count))
  const min = Math.max(1, Math.ceil(most / 2))
  return rows.filter((r) => count(r) >= min)
}

const meanRating = (p: PlayerTally) => p.ratingSum / p.apps

export function computeAwards(t: Tournament): TournamentAwards {
  const teams = new Map<string, TeamTally>()
  const players = new Map<string, PlayerTally>()
  let cardsSeen = false
  let biggest: BiggestWinAward | undefined

  const team = (id: string) => {
    let row = teams.get(id)
    if (!row) {
      row = { teamId: id, played: 0, gf: 0, ga: 0, yellow: 0, red: 0 }
      teams.set(id, row)
    }
    return row
  }

  for (const entry of playedMatches(t)) {
    const r = entry.result!
    const home = team(entry.homeId!)
    const away = team(entry.awayId!)
    home.played++
    away.played++
    home.gf += r.home
    home.ga += r.away
    away.gf += r.away
    away.ga += r.home

    // Biggest margin; on a tie, the one with more goals in it.
    const margin = Math.abs(r.home - r.away)
    const best = biggest ? biggest.winnerGoals - biggest.loserGoals : 0
    if (
      margin > 0 &&
      (margin > best ||
        (margin === best && r.home + r.away > biggest!.winnerGoals + biggest!.loserGoals))
    ) {
      const homeWon = r.home > r.away
      biggest = {
        winnerId: homeWon ? home.teamId : away.teamId,
        loserId: homeWon ? away.teamId : home.teamId,
        winnerGoals: Math.max(r.home, r.away),
        loserGoals: Math.min(r.home, r.away),
      }
    }

    const stats = statsOf(r)
    if (!stats) {
      // No report, but a sending-off simulated with the score still counts.
      for (const red of r.reds ?? []) {
        ;(red.side === "home" ? home : away).red++
        cardsSeen = true
      }
      continue
    }
    for (const line of stats.lines) {
      const side = line.side === "home" ? home : away
      side.yellow += line.yellow
      side.red += line.red
      if (line.yellow || line.red) cardsSeen = true
      if (!line.playerId) continue
      let p = players.get(line.playerId)
      if (!p) {
        p = {
          playerId: line.playerId,
          teamId: side.teamId,
          position: line.position,
          apps: 0,
          goals: 0,
          assists: 0,
          cleanSheets: 0,
          ratingSum: 0,
        }
        players.set(line.playerId, p)
      }
      p.apps++
      p.goals += line.goals
      p.assists += line.assists
      if (line.cleanSheet && line.position === "GK") p.cleanSheets++
      p.ratingSum += line.rating
    }
  }

  const awards: TournamentAwards = { championId: t.winnerId }
  const teamRows = [...teams.values()].filter((r) => r.played > 0)
  if (!teamRows.length) return awards

  const attack = [...teamRows].sort((a, b) => b.gf - a.gf || a.played - b.played)[0]
  if (attack.gf > 0)
    awards.bestAttack = { teamId: attack.teamId, value: attack.gf, played: attack.played }

  const defence = regulars(teamRows, (r) => r.played).sort(
    (a, b) => a.ga / a.played - b.ga / b.played || b.played - a.played
  )[0]
  if (defence)
    awards.bestDefence = {
      teamId: defence.teamId,
      value: defence.ga / defence.played,
      played: defence.played,
    }

  if (biggest) awards.biggestWin = biggest

  if (cardsSeen) {
    const points = (r: TeamTally) => (r.yellow * YELLOW_POINTS + r.red * RED_POINTS) / r.played
    const fair = regulars(teamRows, (r) => r.played).sort(
      (a, b) => points(a) - points(b) || b.played - a.played
    )[0]
    if (fair)
      awards.fairPlay = {
        teamId: fair.teamId,
        value: points(fair),
        played: fair.played,
        yellow: fair.yellow,
        red: fair.red,
      }
  }

  const playerRows = [...players.values()]
  if (!playerRows.length) return awards
  const award = (p: PlayerTally, value: number): PlayerAward => ({
    playerId: p.playerId,
    teamId: p.teamId,
    position: p.position,
    value,
    apps: p.apps,
    goals: p.goals,
    assists: p.assists,
  })

  const scorer = [...playerRows].sort(
    (a, b) => b.goals - a.goals || b.assists - a.assists || a.apps - b.apps
  )[0]
  if (scorer.goals > 0) awards.topScorer = award(scorer, scorer.goals)

  const rated = regulars(playerRows, (p) => p.apps).sort(
    (a, b) => meanRating(b) - meanRating(a) || b.apps - a.apps
  )
  if (rated[0]) awards.bestPlayer = award(rated[0], Math.round(meanRating(rated[0]) * 10) / 10)

  const keeper = playerRows
    .filter((p) => p.position === "GK")
    .sort((a, b) => b.cleanSheets - a.cleanSheets || meanRating(b) - meanRating(a))[0]
  if (keeper && keeper.cleanSheets > 0) awards.goldenGlove = award(keeper, keeper.cleanSheets)

  // The best-rated regulars in each line; anyone short of games only fills a gap.
  const shape = FORMATIONS[TOT_FORMATION]
  const slots: TeamOfTournamentSlot[] = []
  const order: PlayerPosition[] = ["GK", "DEF", "MID", "FWD"]
  const regularIds = new Set(rated.map((p) => p.playerId))
  for (const position of order) {
    const pool = playerRows
      .filter((p) => p.position === position)
      .sort(
        (a, b) =>
          +regularIds.has(b.playerId) - +regularIds.has(a.playerId) ||
          meanRating(b) - meanRating(a) ||
          b.apps - a.apps
      )
    for (const p of pool.slice(0, shape[position])) {
      slots.push({
        position,
        playerId: p.playerId,
        teamId: p.teamId,
        rating: Math.round(meanRating(p) * 10) / 10,
      })
    }
  }
  if (slots.length) awards.teamOfTournament = slots
  return awards
}
