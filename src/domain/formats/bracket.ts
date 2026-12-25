// domain/formats/bracket.ts
import type { Team } from "@/domain/types/team"
import type { KnockoutStage, LegMode, Match, Round, Tournament } from "@/domain/types/tournament"
import { uid, getRoundName, shuffle } from "@/domain/core/utils"
import { resolvePower } from "@/domain/core/power"

/** Every stage that can be given its own leg mode, first to last. The final has a setting of its own. */
export const KNOCKOUT_STAGES: KnockoutStage[] = ["r64", "r32", "r16", "quarterfinal", "semifinal"]

// Maps a round's distance from the final (1 = semifinal, 2 = quarterfinal, …)
// to a named stage. Distances >= 5 all collapse into "r64" — bracket sizes
// beyond 128 share that setting rather than needing their own stage.
export function stageForDistance(distance: number): KnockoutStage {
  if (distance === 1) return "semifinal"
  if (distance === 2) return "quarterfinal"
  if (distance === 3) return "r16"
  if (distance === 4) return "r32"
  return "r64"
}

export function resolveRoundLegMode(
  t: Pick<Tournament, "knockoutLegMode" | "roundLegModes">,
  distanceFromFinal: number
): LegMode {
  return t.roundLegModes?.[stageForDistance(distanceFromFinal)] ?? t.knockoutLegMode ?? "single"
}

// Marks non-bye matches in every round as double-leg per that round's resolved
// stage setting, and the final round per finalLegMode. Shared by every bracket
// builder/rebuild path so the per-round leg logic lives in one place.
export function applyLegModes(
  rounds: Round[],
  t: Pick<Tournament, "knockoutLegMode" | "roundLegModes" | "finalLegMode" | "awayGoals">
) {
  const twoLegged = (m: Match) => {
    const isBye = (m.homeId && !m.awayId) || (!m.homeId && m.awayId)
    if (isBye) return
    m.leg2Result = null
    if (t.awayGoals) m.awayGoals = true
  }
  for (let r = 0; r < rounds.length - 1; r++) {
    const distance = rounds.length - 1 - r
    const mode = resolveRoundLegMode(t, distance)
    if (mode === "double") rounds[r].matches.forEach(twoLegged)
  }
  if (t.finalLegMode === "double" && rounds.length > 0) {
    rounds[rounds.length - 1].matches.forEach(twoLegged)
  }
}

export function applyThirdPlaceLegMode(
  match: Match | undefined,
  t: Pick<Tournament, "thirdPlaceLegMode" | "awayGoals">
) {
  if (match && t.thirdPlaceLegMode === "double") {
    match.leg2Result = null
    if (t.awayGoals) match.awayGoals = true
  }
}

/**
 * Turns the away-goals rule on or off for every two-legged tie still to be
 * decided. A tie already settled keeps the rule it was settled under, so
 * changing the setting never rewrites a result that has happened.
 */
export function setAwayGoalsRule(matches: Iterable<Match | undefined>, on: boolean) {
  for (const m of matches) {
    if (!m || m.leg2Result !== null) continue
    if (on) m.awayGoals = true
    else delete m.awayGoals
  }
}

export function getLoserId(match: Match): string | null {
  const winner = getWinnerId(match)
  if (!winner || !match.result) return null
  return match.homeId === winner ? match.awayId : match.homeId
}

export function getWinnerId(match: Match): string | null {
  if (!match.result) return null

  // Double-leg tie: leg2Result undefined = single-leg
  if (match.leg2Result !== undefined) {
    if (match.leg2Result === null) return null // leg 2 not yet played
    // Aggregate: homeId goals = result.home + leg2Result.away (homeId plays away in leg 2)
    const aggHome = match.result.home + match.leg2Result.away
    const aggAway = match.result.away + match.leg2Result.home
    if (aggHome > aggAway) return match.homeId
    if (aggAway > aggHome) return match.awayId
    // Aggregate tied: penalty (penHome = awayId's pens, penAway = homeId's pens in leg 2)
    if (match.leg2Result.penHome !== undefined && match.leg2Result.penAway !== undefined) {
      if (match.leg2Result.penAway > match.leg2Result.penHome) return match.homeId
      if (match.leg2Result.penHome > match.leg2Result.penAway) return match.awayId
    }
    // Away goals: homeId played away in leg 2, awayId in leg 1. Kicks, when
    // taken, already settled it above.
    if (match.awayGoals) {
      if (match.leg2Result.away > match.result.away) return match.homeId
      if (match.result.away > match.leg2Result.away) return match.awayId
    }
    return null
  }

  // Single-leg
  if (match.result.home > match.result.away) return match.homeId
  if (match.result.away > match.result.home) return match.awayId
  if (match.result.penHome !== undefined && match.result.penAway !== undefined) {
    if (match.result.penHome > match.result.penAway) return match.homeId
    if (match.result.penAway > match.result.penHome) return match.awayId
  }
  return null
}

export function propagateWinners(rounds: Round[], _teams: Team[]) {
  for (let r = 0; r < rounds.length - 1; r++) {
    const curr = rounds[r]
    const next = rounds[r + 1]
    curr.matches.forEach((match, i) => {
      const winnerId = getWinnerId(match)
      const slot = Math.floor(i / 2)
      const isHome = i % 2 === 0
      if (winnerId) {
        if (isHome) next.matches[slot].homeId = winnerId
        else next.matches[slot].awayId = winnerId
      }
    })
  }
}

export function buildBracketRounds(orderedTeams: (Team | null)[]): Round[] {
  const size = orderedTeams.length // must already be power-of-2
  const firstMatches: Match[] = []

  for (let i = 0; i < size / 2; i++) {
    const home = orderedTeams[i * 2] ?? null
    const away = orderedTeams[i * 2 + 1] ?? null
    firstMatches.push({
      id: uid(),
      homeId: home?.id ?? null,
      awayId: away?.id ?? null,
      result: null,
    })
  }

  // auto-resolve byes
  firstMatches.forEach((m) => {
    if (m.homeId && !m.awayId) m.result = { home: 1, away: 0 }
    if (!m.homeId && m.awayId) m.result = { home: 0, away: 1 }
  })

  const rounds: Round[] = [{ name: getRoundName(size / 2), matches: firstMatches }]
  let prev = firstMatches.length
  while (prev > 1) {
    const next = prev / 2
    const matches: Match[] = Array.from({ length: next }, () => ({
      id: uid(),
      homeId: null,
      awayId: null,
      result: null,
    }))
    rounds.push({ name: getRoundName(next), matches })
    prev = next
  }

  return rounds
}

export function buildEmptyBracketRounds(size: number): Round[] {
  const rounds: Round[] = []
  let n = size / 2
  while (n >= 1) {
    rounds.push({
      name: getRoundName(n),
      matches: Array.from({ length: n }, () => ({
        id: uid(),
        homeId: null,
        awayId: null,
        result: null,
      })),
    })
    n = Math.floor(n / 2)
  }
  return rounds
}

export function bracketOrder(n: number): number[] {
  if (n === 1) return [0]
  const half = bracketOrder(n / 2)
  const result: number[] = []
  for (const pos of half) {
    result.push(pos)
    result.push(n - 1 - pos)
  }
  return result
}

// Which `count` of `matchSlotCount` round-1 match slots should hold a bye,
// most-spread-apart first, so byes land in different bracket subtrees
// instead of colliding into the same round-2+ slot.
export function spreadByeSlots(count: number, matchSlotCount: number): number[] {
  if (count <= 0) return []
  return bracketOrder(matchSlotCount).slice(0, count)
}

// Reorders rank-sorted ids (best first) so packDirectSlots' consecutive
// pairing puts a top-half seed against a bottom-half seed in every match,
// instead of pairing adjacent ranks (rank1 vs rank2) directly. Mirrors the
// pot1-vs-pot2 split buildPureBracket uses for its seeded draw.
export function seedPairOrder(ids: string[]): string[] {
  const half = Math.floor(ids.length / 2)
  const top = ids.slice(0, half)
  const bottom = ids.slice(half).reverse()
  const result: string[] = []
  for (let i = 0; i < top.length; i++) {
    result.push(top[i])
    if (bottom[i]) result.push(bottom[i])
  }
  return result
}

// Packs bye recipients (ids[0..byeCount-1]) + remaining ids into round-1 slots,
// spreading byes across match slots via spreadByeSlots so they don't collide
// into the same round-2+ subtree. Shared by group+bracket and league-playoff seeding.
export function packDirectSlots(
  ids: string[],
  byeCount: number,
  matchSlotCount: number,
  teams: Team[]
): (Team | null)[] {
  const teamById = (id?: string) => (id ? (teams.find((t) => t.id === id) ?? null) : null)
  const byeIds = ids.slice(0, byeCount)
  const restIds = ids.slice(byeCount)
  const byeSlotSet = new Set(spreadByeSlots(byeCount, matchSlotCount))
  const slots: (Team | null)[] = new Array(matchSlotCount * 2).fill(null)
  let byeIdx = 0
  let restIdx = 0
  for (let i = 0; i < matchSlotCount; i++) {
    if (byeSlotSet.has(i)) {
      slots[i * 2] = teamById(byeIds[byeIdx++])
    } else {
      slots[i * 2] = teamById(restIds[restIdx++])
      slots[i * 2 + 1] = teamById(restIds[restIdx++])
    }
  }
  return slots
}

export function buildPureBracket(teams: Team[], seeded: boolean, orderedTeams?: Team[]): Round[] {
  const count = teams.length
  const size = Math.pow(2, Math.ceil(Math.log2(count)))
  const byes = size - count

  let seededOrder: (Team | null)[]

  if (orderedTeams) {
    // Drawn order arrives bye-front (`[...byeTeams, home, away, home, away, …]`),
    // the same layout the league-playoff draw produces. Pack it through the
    // shared helper so byes land in different subtrees instead of colliding
    // into the same round-2 slot.
    seededOrder = packDirectSlots(
      orderedTeams.map((t) => t.id),
      byes,
      size / 2,
      teams
    )
  } else if (seeded) {
    const sorted = [...teams].sort((a, b) => resolvePower(b) - resolvePower(a))
    const r2Size = size / 2
    const r2Slots = bracketOrder(r2Size)
    const byeTeams = sorted.slice(0, byes)
    const rest = sorted.slice(byes)
    const half = rest.length / 2
    const pot1 = shuffle(rest.slice(0, half))
    const pot2 = shuffle(rest.slice(half))
    seededOrder = new Array(size).fill(null) as (Team | null)[]
    const byeSlots = spreadByeSlots(byes, r2Size)
    for (let i = 0; i < byeTeams.length; i++) {
      seededOrder[byeSlots[i] * 2] = byeTeams[i]
    }
    for (let i = 0; i < pot1.length; i++) {
      const r2pos = r2Slots[byes + i]
      seededOrder[r2pos * 2] = pot1[i]
      seededOrder[r2pos * 2 + 1] = pot2[i]
    }
  } else {
    const shuffled = shuffle(teams)
    const byeTeams = shuffled.slice(0, byes)
    const rest = shuffled.slice(byes)
    const matchSlots = size / 2
    const byeSlotSet = new Set(spreadByeSlots(byes, matchSlots))
    seededOrder = new Array(size).fill(null) as (Team | null)[]
    let byeIdx = 0
    let restIdx = 0
    for (let i = 0; i < matchSlots; i++) {
      if (byeSlotSet.has(i)) {
        seededOrder[i * 2] = byeTeams[byeIdx++] ?? null
      } else {
        seededOrder[i * 2] = rest[restIdx++] ?? null
        seededOrder[i * 2 + 1] = rest[restIdx++] ?? null
      }
    }
  }

  const rounds = buildBracketRounds(seededOrder)
  propagateWinners(rounds, teams)
  return rounds
}
