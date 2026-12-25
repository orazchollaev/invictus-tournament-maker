// modules/tournament/utils/managerCareer.ts
//
// The managed side's record, season by season. Each season carries its own
// `manager`, so a career is read off the finished and running seasons rather
// than stored anywhere: nothing to keep in step, and seasons played before
// this existed count too.
import { playedMatches, statsOf } from "@/domain"
import type { Tournament } from "@/domain/types/tournament"
import { managerStatus, type ManagerStatus } from "./managerStatus"

export interface ManagerRecord {
  played: number
  won: number
  drawn: number
  lost: number
  gf: number
  ga: number
}

export interface ManagerSeason extends ManagerRecord {
  tournamentId: string
  season: number
  teamId: string
  status: ManagerStatus | null
}

export interface ManagerHighlights {
  biggestWin: { opponentId: string; gf: number; ga: number } | null
  topScorer: { playerId: string; goals: number } | null
}

function emptyRecord(): ManagerRecord {
  return { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0 }
}

/** Every match the managed side has played, seen from its own bench. */
function managedResults(t: Tournament) {
  const teamId = t.manager?.teamId
  if (!teamId) return []
  return playedMatches(t).flatMap((entry) => {
    const { homeId, awayId, result } = entry
    if (!result || !homeId || !awayId) return []
    if (homeId === teamId)
      return [{ gf: result.home, ga: result.away, opponentId: awayId, side: "home", result }]
    if (awayId === teamId)
      return [{ gf: result.away, ga: result.home, opponentId: homeId, side: "away", result }]
    return []
  })
}

/** One season under management, or null for a season nobody was in charge of. */
export function managerSeason(t: Tournament): ManagerSeason | null {
  if (!t.manager) return null
  const record = emptyRecord()
  for (const { gf, ga } of managedResults(t)) {
    record.played++
    record.gf += gf
    record.ga += ga
    if (gf > ga) record.won++
    else if (gf === ga) record.drawn++
    else record.lost++
  }
  return {
    tournamentId: t.id,
    season: t.season,
    teamId: t.manager.teamId,
    status: managerStatus(t),
    ...record,
  }
}

/** Every managed season of one competition with a match played, newest first. */
export function managerCareer(tournaments: Tournament[], name: string): ManagerSeason[] {
  return tournaments
    .filter((t) => t.name === name && t.manager)
    .sort((a, b) => b.season - a.season)
    .flatMap((t) => managerSeason(t) ?? [])
    .filter((s) => s.played > 0)
}

export function careerTotals(seasons: ManagerSeason[]): ManagerRecord & { titles: number } {
  const total = { ...emptyRecord(), titles: 0 }
  for (const s of seasons) {
    total.played += s.played
    total.won += s.won
    total.drawn += s.drawn
    total.lost += s.lost
    total.gf += s.gf
    total.ga += s.ga
    if (s.status?.kind === "champion") total.titles++
  }
  return total
}

/** What stood out for the managed side this season. */
export function managerHighlights(t: Tournament): ManagerHighlights {
  let biggestWin: ManagerHighlights["biggestWin"] = null
  const goals = new Map<string, number>()

  for (const { gf, ga, opponentId, side, result } of managedResults(t)) {
    const margin = biggestWin ? biggestWin.gf - biggestWin.ga : 0
    if (gf - ga > margin || (biggestWin && gf - ga === margin && gf > biggestWin.gf))
      biggestWin = { opponentId, gf, ga }

    for (const line of statsOf(result)?.lines ?? []) {
      if (line.side !== side || !line.playerId || !line.goals) continue
      goals.set(line.playerId, (goals.get(line.playerId) ?? 0) + line.goals)
    }
  }

  let topScorer: ManagerHighlights["topScorer"] = null
  for (const [playerId, n] of goals)
    if (!topScorer || n > topScorer.goals) topScorer = { playerId, goals: n }
  return { biggestWin, topScorer }
}
