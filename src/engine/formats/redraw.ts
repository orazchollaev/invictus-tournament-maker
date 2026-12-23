// engine/formats/redraw.ts
//
// "Draw each round": the next round's pairings come out of a fresh draw among
// the winners once a round is over, instead of following the bracket path
// fixed on day one — the way the FA Cup and the old European Cup were run.
//
// The draw does not write pairings into the next round directly. It reorders
// the finished round (and every round before it, subtree by subtree) so the
// drawn pairs become bracket neighbours, then lets the ordinary path fill the
// next round. The bracket therefore stays a proper tree: the view draws its
// connectors as usual, and every rule that walks the fixed path — clearing
// downstream ties, the third-place tie off the semifinals — keeps working on a
// redrawn bracket unchanged. A drawn round is marked, so a corrected result
// later on swaps the new winner into the existing pairing instead of drawing
// the round again.
import type { Round } from "@/modules/tournament/types"
import { getWinnerId } from "./bracket"
import { shuffleWith } from "@/engine/core/utils"

/** Every tie in the round has a winner. Round one's empty slots count as settled. */
export function roundDecided(round: Round, first = false): boolean {
  return round.matches.every((m) => {
    if (!m.homeId && !m.awayId) return first
    return getWinnerId(m) !== null
  })
}

/** Paired already: by a draw, or — a bracket switched over mid-way — by a result. */
export function roundIsDrawn(round: Round): boolean {
  return !!round.drawn || round.matches.some((m) => m.result)
}

/**
 * Puts round `r`'s matches in `order` and carries every earlier round along,
 * a whole subtree at a time, so each match keeps the two ties that fed it.
 * A bracket whose rounds do not halve cleanly is left as it is.
 */
export function permuteSubtrees(rounds: Round[], r: number, order: number[]): boolean {
  for (let j = 0; j <= r; j++) {
    if (rounds[j].matches.length !== order.length * 2 ** (r - j)) return false
  }
  for (let j = 0; j <= r; j++) {
    const block = 2 ** (r - j)
    const old = rounds[j].matches
    rounds[j].matches = order.flatMap((k) => old.slice(k * block, (k + 1) * block))
  }
  return true
}

function fillFromPath(curr: Round, next: Round) {
  curr.matches.forEach((match, i) => {
    const winnerId = getWinnerId(match)
    const slot = next.matches[Math.floor(i / 2)]
    if (!winnerId || !slot) return
    if (i % 2 === 0) slot.homeId = winnerId
    else slot.awayId = winnerId
  })
}

/**
 * The redraw counterpart of propagateWinners. A round not drawn yet stays
 * empty until the round before it is complete, then is drawn at random from
 * its winners; a drawn round fills from its pairing as any bracket does.
 *
 * Returns the indices of the rounds drawn by this call, so a caller can show
 * the draw happening.
 */
export function propagateRedraw(rounds: Round[], rng: () => number = Math.random): number[] {
  const drawn: number[] = []
  for (let r = 0; r < rounds.length - 1; r++) {
    const next = rounds[r + 1]
    if (!roundIsDrawn(next)) {
      // Nobody is paired before everyone is through — including a bye's team,
      // which the fixed path would have placed straight away.
      for (const m of next.matches) {
        m.homeId = null
        m.awayId = null
      }
      if (!roundDecided(rounds[r], r === 0)) continue
      const order = shuffleWith(
        rounds[r].matches.map((_, i) => i),
        rng
      )
      if (!permuteSubtrees(rounds, r, order)) continue
      next.drawn = true
      drawn.push(r + 1)
    }
    fillFromPath(rounds[r], next)
  }
  return drawn
}

/** The pairs a drawn round holds, home first, for the reveal. */
export function roundPairs(round: Round): [string, string][] {
  return round.matches.flatMap((m) => (m.homeId && m.awayId ? [[m.homeId, m.awayId]] : [])) as [
    string,
    string,
  ][]
}
