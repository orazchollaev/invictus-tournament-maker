// features/poster/utils/posterSections.ts
//
// What the shareable tournament poster shows, worked out from the tournament
// alone: every table and every knockout round, in the order the competition
// was played. The poster component only lays these out.
import { getWinnerId, topoOrder } from "@/domain"
import type { GroupStanding, Match, Round, Tournament } from "@/domain/types/tournament"
import { phaseTournamentView } from "@/domain/phases/phaseView"

/** Section titles the caller translates; round and group names stay raw engine labels. */
export interface PosterLabels {
  groups: string
  league: string
  swiss: string
  bracket: string
  playoff: string
  thirdPlace: string
}

/**
 * Match rows a knockout section prints at most. A 256-team bracket would
 * otherwise make an image too tall to read once scaled to fit a phone's canvas
 * limit, so the earliest rounds give way first; the final always stays.
 */
export const POSTER_MAX_MATCHES = 48

export interface PosterMatch {
  homeId: string
  awayId: string
  /** Leg 1, then leg 2 for a two-legged tie; null until played. */
  legs: ({ home: number; away: number } | null)[]
  /** Shootout score from the home side's view, when the tie went to one. */
  pens?: { home: number; away: number }
  winnerId: string | null
}

export interface PosterRound {
  /** Raw engine round name ("Semi-Finals"), or an already translated label. */
  name: string
  matches: PosterMatch[]
}

export type PosterSection =
  | { kind: "table"; title: string; rows: GroupStanding[] }
  | { kind: "groups"; title: string; groups: { name: string; rows: GroupStanding[] }[] }
  | { kind: "rounds"; title: string; rounds: PosterRound[] }

/**
 * A tie as the poster prints it. Leg 2 is stored the way it was played (the
 * away side at home), so it is flipped back here to read left to right with
 * leg 1 — the same frame `getWinnerId` adds the aggregate in.
 */
function posterMatch(match: Match): PosterMatch | null {
  if (!match.homeId || !match.awayId) return null // a bye, not a fixture
  const leg1 = match.result ? { home: match.result.home, away: match.result.away } : null
  const legs: PosterMatch["legs"] = [leg1]
  let pens: PosterMatch["pens"]

  if (match.leg2Result !== undefined) {
    const leg2 = match.leg2Result
    legs.push(leg2 ? { home: leg2.away, away: leg2.home } : null)
    if (leg2?.penHome !== undefined && leg2.penAway !== undefined) {
      pens = { home: leg2.penAway, away: leg2.penHome }
    }
  } else if (match.result?.penHome !== undefined && match.result.penAway !== undefined) {
    pens = { home: match.result.penHome, away: match.result.penAway }
  }

  return { homeId: match.homeId, awayId: match.awayId, legs, pens, winnerId: getWinnerId(match) }
}

function posterRound(name: string, matches: Match[]): PosterRound | null {
  const shown = matches.map(posterMatch).filter((m): m is PosterMatch => m !== null)
  return shown.length ? { name, matches: shown } : null
}

function roundsOf(rounds: Round[], thirdPlace: Match | undefined, labels: PosterLabels) {
  const list = rounds
    .map((round) => posterRound(round.name, round.matches))
    .filter((r): r is PosterRound => r !== null)
  const third = thirdPlace ? posterRound(labels.thirdPlace, [thirdPlace]) : null
  if (third) {
    // The third-place match is played before the final, so it sits just above it.
    const finalAt = list.length - 1
    list.splice(Math.max(finalAt, 0), 0, third)
  }
  let total = list.reduce((n, r) => n + r.matches.length, 0)
  while (list.length > 1 && total > POSTER_MAX_MATCHES) total -= list.shift()!.matches.length
  return list
}

/** The sections of one fixed-format tournament, or of one phase seen as one. */
function sectionsOfView(t: Tournament, labels: PosterLabels, titleOverride?: string) {
  const sections: PosterSection[] = []
  const title = (fallback: string) => titleOverride ?? fallback

  t.tiers?.forEach((tier) => {
    sections.push({ kind: "table", title: tier.name, rows: tier.league.standings })
  })

  if (t.groups?.length) {
    sections.push({
      kind: "groups",
      title: title(labels.groups),
      groups: t.groups.map((g) => ({ name: g.name, rows: g.standings })),
    })
  }

  if (t.league?.standings.length) {
    sections.push({
      kind: "table",
      title: title(t.format === "swiss" ? labels.swiss : labels.league),
      rows: t.league.standings,
    })
  }

  const rounds = roundsOf(t.rounds, t.thirdPlaceMatch, labels)
  if (rounds.length) {
    // After a table the knockout is that table's play-off; on its own it is the bracket.
    const afterTable = !!(t.tiers?.length || t.league?.standings.length)
    sections.push({
      kind: "rounds",
      title: title(afterTable ? labels.playoff : labels.bracket),
      rounds,
    })
  }

  return sections
}

export function buildPosterSections(t: Tournament, labels: PosterLabels): PosterSection[] {
  if (t.format !== "custom" || !t.phases?.length) return sectionsOfView(t, labels)

  const phases = topoOrder(t.phases, t.phaseEdges ?? []) ?? t.phases
  return phases
    .filter((phase) => phase.status !== "pending")
    .flatMap((phase) => sectionsOfView(phaseTournamentView(t, phase), labels, phase.name))
}
