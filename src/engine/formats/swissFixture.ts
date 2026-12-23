// engine/formats/swissFixture.ts
//
// Turning Swiss pairings into matchdays, with home and away shared out.
import type { SwissPairing } from "./swissPairing"
import { shuffleWith, uid } from "@/engine/core/utils"
import type { LeagueMatchday, GroupMatch } from "@/modules/tournament/types"

// ─── Home / away ─────────────────────────────────────────────────

/**
 * Turns unordered pairings into matches.
 *
 * With `balance` on this is an Eulerian orientation: pairing up the odd-degree
 * teams with temporary edges makes every degree even, so each component has an
 * Euler circuit; walking it and orienting each edge the way it was traversed
 * gives every team an equal number of home and away games. Dropping the
 * temporary edges afterwards can leave a team one off, which is the best any
 * orientation can do when its match count is odd.
 *
 * A plain left-to-right greedy is not enough here — it drifts to a gap of two
 * or more once the pairing graph is dense.
 */
export function assignHomeAway(
  pairs: SwissPairing[],
  balance: boolean,
  rng: () => number
): SwissPairing[] {
  if (!balance) {
    return pairs.map(([a, b]) => (rng() < 0.5 ? [a, b] : [b, a]) as SwissPairing)
  }
  if (!pairs.length) return []

  // Adjacency over edge indices; indices >= pairs.length are the temporary
  // edges added to even out odd degrees and are discarded at the end.
  const adj = new Map<string, number[]>()
  const ends: SwissPairing[] = [...pairs]
  const link = (a: string, b: string, idx: number) => {
    if (!adj.has(a)) adj.set(a, [])
    if (!adj.has(b)) adj.set(b, [])
    adj.get(a)!.push(idx)
    adj.get(b)!.push(idx)
  }
  pairs.forEach(([a, b], i) => link(a, b, i))

  const odd = shuffleWith(
    [...adj.keys()].filter((id) => adj.get(id)!.length % 2 === 1),
    rng
  )
  for (let i = 0; i + 1 < odd.length; i += 2) {
    ends.push([odd[i], odd[i + 1]])
    link(odd[i], odd[i + 1], ends.length - 1)
  }

  const usedEdge = new Array<boolean>(ends.length).fill(false)
  const cursor = new Map<string, number>()
  const directed = new Array<SwissPairing | null>(pairs.length).fill(null)

  // Hierholzer, once per component.
  for (const start of adj.keys()) {
    if (adj.get(start)!.every((e) => usedEdge[e])) continue
    const stack: string[] = [start]
    while (stack.length) {
      const v = stack[stack.length - 1]
      const list = adj.get(v)!
      let i = cursor.get(v) ?? 0
      while (i < list.length && usedEdge[list[i]]) i++
      cursor.set(v, i)
      if (i === list.length) {
        stack.pop()
        continue
      }
      const edgeIdx = list[i]
      usedEdge[edgeIdx] = true
      const [x, y] = ends[edgeIdx]
      const next = x === v ? y : x
      // Traversed v → next, so v hosts.
      if (edgeIdx < pairs.length) directed[edgeIdx] = [v, next]
      stack.push(next)
    }
  }

  return directed.map((d, i) => d ?? pairs[i])
}

// ─── Matchdays ───────────────────────────────────────────────────

/**
 * Fallback packer for a fixture that was built without matchdays in mind
 * (the analytic graph). Slicing an existing graph into rounds is edge
 * colouring and greedy passes at it leave the last rounds nearly empty, which
 * is exactly why `buildSwissSchedule` is the primary path — this only runs
 * when that search comes up empty.
 *
 * A matchday always takes at least one match, so this always terminates.
 */
export function packSwissRounds(pairs: SwissPairing[], teamCount: number): SwissPairing[][] {
  const perRound = Math.max(1, Math.floor(teamCount / 2))
  const remaining = [...pairs]
  const rounds: SwissPairing[][] = []

  const remDeg = new Map<string, number>()
  for (const [a, b] of pairs) {
    remDeg.set(a, (remDeg.get(a) ?? 0) + 1)
    remDeg.set(b, (remDeg.get(b) ?? 0) + 1)
  }
  const deg = (id: string) => remDeg.get(id) ?? 0

  while (remaining.length) {
    const order = remaining
      .map((pair, idx) => ({ idx, weight: deg(pair[0]) + deg(pair[1]) }))
      .sort((x, y) => y.weight - x.weight)

    const used = new Set<string>()
    const round: SwissPairing[] = []
    const taken = new Set<number>()
    for (const { idx } of order) {
      if (round.length >= perRound) break
      const [home, away] = remaining[idx]
      if (used.has(home) || used.has(away)) continue
      used.add(home)
      used.add(away)
      taken.add(idx)
      round.push(remaining[idx])
      remDeg.set(home, deg(home) - 1)
      remDeg.set(away, deg(away) - 1)
    }

    rounds.push(round)
    for (let i = remaining.length - 1; i >= 0; i--) if (taken.has(i)) remaining.splice(i, 1)
  }

  return rounds
}

/**
 * Repeats the rounds once per leg, flipping home/away on every odd leg so a
 * two-legged Swiss gives each pairing one home and one away fixture — the same
 * convention `buildGroupFixture` uses.
 */
export function buildSwissMatchdays(baseRounds: SwissPairing[][], legs = 1): LeagueMatchday[] {
  const matchdays: LeagueMatchday[] = []

  for (let leg = 0; leg < Math.max(1, legs); leg++) {
    for (const round of baseRounds) {
      const matches: GroupMatch[] = round.map(([home, away]) => {
        const [h, a] = leg % 2 === 0 ? [home, away] : [away, home]
        return { id: uid(), homeId: h, awayId: a, result: null }
      })
      matchdays.push({ name: `Matchday ${matchdays.length + 1}`, matches })
    }
  }

  return matchdays
}
