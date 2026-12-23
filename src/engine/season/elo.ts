// engine/season/elo.ts
//
// An Elo-style rating per team, carried across every tournament in the app.
//
// The ratings are never stored. They are replayed from the match history each
// time it changes: every played fixture, tournaments oldest first, matches in
// the order each tournament holds them. Editing or clearing a result therefore
// cannot double-count or leave a stale delta behind — the next replay simply
// sees the corrected history. A full replay is a few arithmetic operations per
// match, cheap next to anything that reads the history in the first place.
//
// Formula, World Football Elo style and kept simple:
//   expected  E = 1 / (1 + 10^((Rb - Ra - home) / 400))
//   change    K · G · (W - E)
// where W is 1 / 0.5 / 0 (a tie settled on kicks counts as a draw), G grows
// with the margin of victory and `home` is a fixed edge, dropped on neutral
// ground. Everyone starts from a rating seeded off their static power.
import type { Team } from "@/modules/teams/types"
import type { Tournament } from "@/modules/tournament/types"
import { forEachMatch, isBye, type MatchEntry } from "@/engine/core/matchIterator"

/** Rating points per point of power: power 50 seeds at 1500, power 80 at 1800. */
export const ELO_PER_POWER = 10
export const ELO_BASE = 1000
export const ELO_K = 30
export const ELO_HOME = 60
/** How many past changes each team keeps for the history view. */
export const ELO_HISTORY = 30

export function seedRating(power: number): number {
  return ELO_BASE + power * ELO_PER_POWER
}

/** Margin-of-victory multiplier: 1 for a one-goal game, then growing slowly. */
export function goalFactor(goalDiff: number): number {
  const d = Math.abs(goalDiff)
  if (d <= 1) return 1
  if (d === 2) return 1.5
  return (11 + d) / 8
}

export function expectedScore(rating: number, opponent: number, homeEdge = 0): number {
  return 1 / (1 + 10 ** ((opponent - rating - homeEdge) / 400))
}

/** The home side's change; the away side's is its negative. */
export function eloDelta(
  home: number,
  away: number,
  homeGoals: number,
  awayGoals: number,
  opts: { neutral?: boolean; shootout?: boolean } = {}
): number {
  const w = opts.shootout || homeGoals === awayGoals ? 0.5 : homeGoals > awayGoals ? 1 : 0
  const e = expectedScore(home, away, opts.neutral ? 0 : ELO_HOME)
  return ELO_K * goalFactor(homeGoals - awayGoals) * (w - e)
}

export interface EloChange {
  tournamentId: string
  tournamentName: string
  season: number
  opponentId: string
  goalsFor: number
  goalsAgainst: number
  /** Rating after this match. */
  rating: number
  delta: number
}

export interface EloRow {
  teamId: string
  rating: number
  seed: number
  played: number
  /** The latest changes, oldest first, at most ELO_HISTORY of them. */
  history: EloChange[]
}

/** A one-off final its tournament (or phase) sends to neutral ground. */
function isNeutral(t: Tournament, entry: MatchEntry): boolean {
  const src = entry.source
  if (src.kind !== "knockout" || entry.isDoubleLeg) return false
  const phase = src.phaseId ? t.phases?.find((p) => p.id === src.phaseId) : undefined
  if (phase) {
    const cfg = phase.config
    const neutral = cfg.kind === "knockout" && !!cfg.knockout.neutralFinal
    return neutral && src.roundIdx === (phase.rounds?.length ?? 0) - 1
  }
  return !!t.neutralFinal && !t.doubleElim && src.roundIdx === t.rounds.length - 1
}

/**
 * Every team's rating after replaying the whole history. Teams that have not
 * played sit on their seed. Matches against a team no longer in the list are
 * skipped, since there is no rating to measure them against.
 */
export function computeEloRatings(
  tournaments: readonly Tournament[],
  teams: readonly Team[]
): Map<string, EloRow> {
  const rows = new Map<string, EloRow>()
  for (const team of teams) {
    const seed = seedRating(team.power)
    rows.set(team.id, { teamId: team.id, rating: seed, seed, played: 0, history: [] })
  }

  const ordered = [...tournaments].sort((a, b) => a.createdAt - b.createdAt)
  for (const t of ordered) {
    forEachMatch(t, (entry) => {
      const r = entry.result
      if (!r || isBye(entry)) return
      const home = rows.get(entry.homeId!)
      const away = rows.get(entry.awayId!)
      if (!home || !away || home === away) return
      const delta = eloDelta(home.rating, away.rating, r.home, r.away, {
        neutral: isNeutral(t, entry),
        shootout: r.penHome !== undefined && r.penAway !== undefined,
      })
      record(home, t, away.teamId, r.home, r.away, delta)
      record(away, t, home.teamId, r.away, r.home, -delta)
    })
  }
  return rows
}

function record(
  row: EloRow,
  t: Tournament,
  opponentId: string,
  goalsFor: number,
  goalsAgainst: number,
  delta: number
) {
  row.rating += delta
  row.played++
  row.history.push({
    tournamentId: t.id,
    tournamentName: t.name,
    season: t.season,
    opponentId,
    goalsFor,
    goalsAgainst,
    rating: row.rating,
    delta,
  })
  if (row.history.length > ELO_HISTORY) row.history.shift()
}

/** Power points a rating sits above (or below) its seed — what dynamic power adds. */
export function eloPowerShift(row: EloRow | undefined): number {
  if (!row) return 0
  return (row.rating - row.seed) / ELO_PER_POWER
}

/** Static power moved by the rating's shift, kept on the 1-100 scale. */
export function dynamicPower(power: number, row: EloRow | undefined): number {
  return Math.max(1, Math.min(100, Math.round(power + eloPowerShift(row))))
}
