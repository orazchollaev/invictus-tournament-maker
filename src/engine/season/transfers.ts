// engine/season/transfers.ts
//
// The summer window a tournament with automatic transfers runs before each
// new season. Every deal is a straight swap within one position: the buying
// club signs a better player and sends its weakest player in that position the
// other way (or releases him, when the signing was a free agent). Squad sizes
// and position balance therefore never change, so a squad that was ready to
// play stays ready, and nobody has to pick lineups again.
import type { PlayerPosition } from "@/modules/players/types"

export interface TransferTeam {
  id: string
  power: number
}

export interface TransferPlayer {
  id: string
  teamId: string // "" for a free agent
  position: PlayerPosition
  power: number
}

export interface TransferDeal {
  /** The signing. */
  playerId: string
  /** Where he came from: a club id, or "" when he was a free agent. */
  fromTeamId: string
  toTeamId: string
  /** The buyer's player who went the other way: to the selling club, or released. */
  swappedId: string
}

/** Deals per club taking part, on average, before the random spread. */
const DEALS_PER_TEAM = 0.75

/** How far above its own strength a club still sells to a weaker buyer, in power points. */
const SELL_UP_MARGIN = 8

/** Tries per intended deal: a club with nobody worth buying for gives up quietly. */
const ATTEMPTS_PER_DEAL = 4

function pickWeighted<T>(items: T[], weight: (item: T) => number, rng: () => number): T {
  const weights = items.map(weight)
  let roll = rng() * weights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < items.length; i++) {
    roll -= weights[i]
    if (roll <= 0) return items[i]
  }
  return items[items.length - 1]
}

function average(values: number[]): number {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0
}

/**
 * Plans one transfer window. Pure: nothing is moved here, the caller applies
 * the deals (see `applyTransferDeals`).
 *
 * Stronger clubs buy more often and pull talent up from weaker ones; a club
 * never sells to one far below it. A signing is always an upgrade on the player
 * he replaces, and is drawn towards the buyer's own level rather than always
 * the best player available, so the same superstar is not bought every year.
 * `lockedTeamIds` (the side the user manages) neither buys nor sells.
 */
export function planTransferWindow(
  teams: TransferTeam[],
  players: TransferPlayer[],
  rng: () => number,
  lockedTeamIds: ReadonlySet<string> = new Set()
): TransferDeal[] {
  const teamById = new Map(teams.map((t) => [t.id, t]))
  const clubs = teams.filter(
    (t) => !lockedTeamIds.has(t.id) && players.some((p) => p.teamId === t.id)
  )
  if (!clubs.length) return []

  // Free agents can be signed too; players at locked or unrelated clubs cannot.
  const market = players.filter(
    (p) => p.teamId === "" || (teamById.has(p.teamId) && !lockedTeamIds.has(p.teamId))
  )

  const moved = new Set<string>()
  const deals: TransferDeal[] = []
  const target = Math.round(clubs.length * DEALS_PER_TEAM * (0.5 + rng()))

  for (let tries = 0; deals.length < target && tries < target * ATTEMPTS_PER_DEAL; tries++) {
    const buyer = pickWeighted(clubs, (c) => Math.max(1, c.power) ** 2, rng)
    const squad = market.filter((p) => p.teamId === buyer.id && !moved.has(p.id))
    if (!squad.length) continue

    const position = squad[Math.floor(rng() * squad.length)].position
    const outgoing = squad
      .filter((p) => p.position === position)
      .reduce((weakest, p) => (p.power < weakest.power ? p : weakest))

    const candidates = market.filter((p) => {
      if (moved.has(p.id) || p.teamId === buyer.id || p.position !== position) return false
      if (p.power <= outgoing.power) return false
      const seller = teamById.get(p.teamId)
      return !seller || seller.power <= buyer.power + SELL_UP_MARGIN
    })
    if (!candidates.length) continue

    const level = average(squad.map((p) => p.power))
    const signing = pickWeighted(candidates, (p) => 1 / (1 + Math.abs(p.power - level)), rng)

    moved.add(signing.id)
    moved.add(outgoing.id)
    deals.push({
      playerId: signing.id,
      fromTeamId: signing.teamId,
      toTeamId: buyer.id,
      swappedId: outgoing.id,
    })
  }

  return deals
}

/**
 * Carries the deals out on the player records: each signing joins his new
 * club, the player he replaces takes his old place, and the two swap shirt
 * numbers, so neither squad ends up with two players wearing the same one.
 */
export function applyTransferDeals<P extends { id: string; teamId: string; number?: number }>(
  players: P[],
  deals: TransferDeal[]
): void {
  const byId = new Map(players.map((p) => [p.id, p]))
  for (const deal of deals) {
    const signing = byId.get(deal.playerId)
    const swapped = byId.get(deal.swappedId)
    if (!signing || !swapped) continue
    signing.teamId = deal.toTeamId
    swapped.teamId = deal.fromTeamId
    const number = signing.number
    signing.number = swapped.number
    swapped.number = number
  }
}
