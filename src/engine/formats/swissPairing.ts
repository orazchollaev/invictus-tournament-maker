// engine/formats/swissPairing.ts
//
// Who plays whom in a Swiss league: pots, and an equal number of opponents from each.
import type { Team } from "@/modules/teams/types"
import type { Pot } from "@/engine/draw/drawCeremony"
import { resolvePower } from "@/engine/core/power"
import { shuffleWith } from "@/engine/core/utils"

export const SWISS_MIN_TEAMS = 4

export type SwissPairing = [string, string]

// ─── Pots ────────────────────────────────────────────────────────

/**
 * Power-ranked pots, strongest first. `potCount <= 1` yields a single pot
 * holding everyone, which is exactly what the "random" draw type wants.
 * Sizes are as even as possible; `validateSwissConfig` is what refuses the
 * uneven case, this function never throws.
 */
export function buildSwissPots(teams: Team[], potCount: number): Pot[] {
  const count = Math.max(1, Math.floor(potCount))
  if (count <= 1) return [{ label: "Pot 1", teamIds: teams.map((t) => t.id) }]

  const sorted = [...teams].sort((a, b) => resolvePower(b) - resolvePower(a))
  const size = Math.ceil(sorted.length / count)
  const pots: Pot[] = []
  for (let i = 0; i < sorted.length; i += size) {
    pots.push({
      label: `Pot ${pots.length + 1}`,
      teamIds: sorted.slice(i, i + size).map((t) => t.id),
    })
  }
  return pots
}

// ─── Validation ──────────────────────────────────────────────────

/**
 * Returns i18n key suffixes for every problem with the requested shape;
 * an empty array means `buildSwissPairings` is guaranteed to succeed.
 *
 * The pot rules exist because a q-per-pot quota is only satisfiable when the
 * pots are the same size (team A owing q opponents to pot 2 implies pot 2 owes
 * the same back), and because a q-regular graph on S vertices needs S·q even.
 */
export function validateSwissConfig(
  teamCount: number,
  opponentCount: number,
  potCount: number
): string[] {
  const errors: string[] = []
  const pots = Math.max(1, Math.floor(potCount))

  if (teamCount < SWISS_MIN_TEAMS) errors.push("minTeams")
  if (opponentCount < 1) errors.push("minOpponents")
  if (opponentCount > teamCount - 1) errors.push("tooManyOpponents")
  if ((teamCount * opponentCount) % 2 !== 0) errors.push("oddProduct")

  if (pots > 1) {
    if (teamCount % pots !== 0) errors.push("potSizeUneven")
    if (opponentCount % pots !== 0) errors.push("potDivision")

    // Only meaningful once the divisibility rules above hold. A quota larger
    // than the pot needs no rule of its own: with equal pots it would require
    // opponentCount > teamCount - potCount, and the only multiple of potCount
    // in that range is teamCount itself, already caught by tooManyOpponents.
    if (teamCount % pots === 0 && opponentCount % pots === 0) {
      const potSize = teamCount / pots
      const quota = opponentCount / pots
      if ((potSize * quota) % 2 !== 0) errors.push("oddPotQuota")
    }
  }

  return errors
}

// ─── Pairing graphs ──────────────────────────────────────────────

/**
 * q-regular graph on one pot, built as a circulant: pick `floor(q/2)` distinct
 * step sizes and connect every team to the teams that many places away around
 * the ring. An odd `q` adds the diametric matching, which needs an even pot.
 */
function ownPotEdges(ids: string[], quota: number, rng: () => number): SwissPairing[] {
  const n = ids.length
  if (quota < 1 || n < 2) return []

  const edges: SwissPairing[] = []
  const pairSteps = Math.floor(quota / 2)
  // Steps k and n-k describe the same edge set, so only 1..floor((n-1)/2) count.
  const available: number[] = []
  for (let k = 1; k <= Math.floor((n - 1) / 2); k++) available.push(k)
  const steps = shuffleWith(available, rng).slice(0, pairSteps)

  for (const k of steps) {
    for (let i = 0; i < n; i++) edges.push([ids[i], ids[(i + k) % n]])
  }

  if (quota % 2 === 1) {
    // Requires an even pot — guaranteed by the `oddPotQuota` validation rule.
    const half = n / 2
    for (let i = 0; i < half; i++) edges.push([ids[i], ids[i + half]])
  }

  return edges
}

/**
 * Bipartite q-regular graph between two equally sized pots: `q` distinct
 * rotations of one side against the other. Each rotation is a perfect matching
 * and distinct rotations never repeat an edge.
 */
function crossPotEdges(a: string[], b: string[], quota: number, rng: () => number): SwissPairing[] {
  const n = Math.min(a.length, b.length)
  if (quota < 1 || n < 1) return []

  const offsets = shuffleWith(
    Array.from({ length: n }, (_, i) => i),
    rng
  ).slice(0, Math.min(quota, n))

  const edges: SwissPairing[] = []
  for (const off of offsets) {
    for (let i = 0; i < n; i++) edges.push([a[i], b[(i + off) % n]])
  }
  return edges
}

/**
 * The analytic opponent graph — correct quotas, but no notion of matchdays.
 * Used as the fallback when the round-by-round search below cannot find a
 * schedule, so a draw always produces something playable.
 */
export function buildPairingsAnalytically(
  pots: string[][],
  opponentCount: number,
  rng: () => number
): SwissPairing[] {
  const quota = opponentCount / pots.length
  // Shuffling each pot is what makes the circulant/rotation structure look like
  // a real draw rather than a fixed pattern.
  const shuffled = pots.map((p) => shuffleWith(p, rng))

  const edges: SwissPairing[] = []
  for (let p = 0; p < shuffled.length; p++) {
    edges.push(...ownPotEdges(shuffled[p], quota, rng))
    for (let q = p + 1; q < shuffled.length; q++) {
      edges.push(...crossPotEdges(shuffled[p], shuffled[q], quota, rng))
    }
  }

  return shuffleWith(edges, rng)
}

const ROUND_ATTEMPTS = 60

const SCHEDULE_ATTEMPTS = 40

interface ScheduleState {
  /** How many more opponents each team still owes to each pot. */
  need: Map<string, number[]>
  potOf: Map<string, number>
  played: Set<string>
}

const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

function initState(pots: string[][], quota: number): ScheduleState {
  const need = new Map<string, number[]>()
  const potOf = new Map<string, number>()
  pots.forEach((ids, p) =>
    ids.forEach((id) => {
      potOf.set(id, p)
      need.set(id, new Array(pots.length).fill(quota))
    })
  )
  return { need, potOf, played: new Set() }
}

function canPair(st: ScheduleState, a: string, b: string): boolean {
  if (a === b) return false
  if (st.played.has(pairKey(a, b))) return false
  return st.need.get(a)![st.potOf.get(b)!] > 0 && st.need.get(b)![st.potOf.get(a)!] > 0
}

/**
 * One matchday: a matching over the teams that still owe fixtures, built
 * most-constrained-first (the team with the fewest legal partners is paired
 * first) so the round does not strand anyone. Returns null if it could not
 * reach `desired` matches.
 */
function tryBuildRound(
  st: ScheduleState,
  teams: string[],
  desired: number,
  rng: () => number
): SwissPairing[] | null {
  const pool = shuffleWith(
    teams.filter((id) => st.need.get(id)!.some((n) => n > 0)),
    rng
  )
  const used = new Set<string>()
  const round: SwissPairing[] = []

  while (round.length < desired) {
    const open = pool.filter((id) => !used.has(id))
    let best: string | null = null
    let bestPartners: string[] = []
    for (const u of open) {
      const partners = open.filter((v) => canPair(st, u, v))
      if (best === null || partners.length < bestPartners.length) {
        best = u
        bestPartners = partners
      }
      if (partners.length === 0) break
    }
    if (best === null || bestPartners.length === 0) return null

    // Among the legal partners prefer the busiest, so teams that still owe a
    // lot of fixtures do not pile up in the final rounds.
    const totalNeed = (id: string) => st.need.get(id)!.reduce((a, b) => a + b, 0)
    const maxNeed = Math.max(...bestPartners.map(totalNeed))
    const busiest = bestPartners.filter((v) => totalNeed(v) === maxNeed)
    const partner = busiest[Math.floor(rng() * busiest.length)]

    used.add(best)
    used.add(partner)
    round.push([best, partner])
  }

  return round
}

function commitRound(st: ScheduleState, round: SwissPairing[]) {
  for (const [a, b] of round) {
    st.played.add(pairKey(a, b))
    st.need.get(a)![st.potOf.get(b)!]--
    st.need.get(b)![st.potOf.get(a)!]--
  }
}

/**
 * Builds the fixture one matchday at a time instead of pairing everyone up
 * first and slicing the result into rounds afterwards.
 *
 * That ordering is the whole point: slicing an existing graph into rounds is
 * edge colouring, and a greedy pass at it strands the busiest teams — the last
 * matchdays end up with a handful of games while the first are full. Choosing
 * a full matching *as* each round is generated keeps every matchday at
 * `floor(teams / 2)` matches.
 *
 * Returns null if no schedule was found within the retry budget; the caller
 * falls back to the analytic graph.
 */
export function buildSwissSchedule(
  potIds: string[][],
  opponentCount: number,
  rng: () => number
): SwissPairing[][] | null {
  const pots = potIds.filter((p) => p.length > 0)
  if (!pots.length) return null

  const teams = pots.flat()
  const teamCount = teams.length
  if (validateSwissConfig(teamCount, opponentCount, pots.length).length) return null

  const quota = opponentCount / pots.length
  const perRound = Math.floor(teamCount / 2)
  const totalEdges = (teamCount * opponentCount) / 2
  // An odd field cannot seat everyone every matchday, so it needs a round more
  // than the opponent count — and then the leftovers have to be spread across
  // all of them rather than dumped into the last one.
  const roundCount = Math.ceil(totalEdges / perRound)

  for (let attempt = 0; attempt < SCHEDULE_ATTEMPTS; attempt++) {
    const st = initState(pots, quota)
    const rounds: SwissPairing[][] = []
    let placed = 0
    let failed = false

    while (placed < totalEdges && rounds.length < roundCount + 2) {
      const owing = teams.filter((id) => st.need.get(id)!.some((n) => n > 0)).length
      const roundsLeft = Math.max(1, roundCount - rounds.length)
      const desired = Math.min(
        perRound,
        Math.floor(owing / 2),
        Math.ceil((totalEdges - placed) / roundsLeft)
      )
      if (desired < 1) {
        failed = true
        break
      }

      // Hold out for the balanced size first; only shrink the round if no
      // arrangement of that size exists, which keeps matchdays even in practice.
      let round: SwissPairing[] | null = null
      for (let size = desired; size >= 1 && !round; size--) {
        const budget = size === desired ? ROUND_ATTEMPTS : 4
        for (let i = 0; i < budget && !round; i++) {
          round = tryBuildRound(st, teams, size, rng)
        }
      }
      if (!round) {
        failed = true
        break
      }

      commitRound(st, round)
      rounds.push(round)
      placed += round.length
    }

    if (!failed && placed === totalEdges) return rounds
  }

  return null
}

/**
 * The full opponent graph. Every team ends up with exactly `opponentCount`
 * distinct opponents, and — when there is more than one pot — exactly
 * `opponentCount / potCount` of them from each pot.
 *
 * Returns null only if the configuration is invalid; callers should have run
 * `validateSwissConfig` first.
 */
export function buildSwissPairings(
  potIds: string[][],
  opponentCount: number,
  rng: () => number
): SwissPairing[] | null {
  const pots = potIds.filter((p) => p.length > 0)
  if (!pots.length) return null

  const teamCount = pots.reduce((n, p) => n + p.length, 0)
  if (validateSwissConfig(teamCount, opponentCount, pots.length).length) return null

  const schedule = buildSwissSchedule(pots, opponentCount, rng)
  return schedule ? schedule.flat() : buildPairingsAnalytically(pots, opponentCount, rng)
}

/**
 * The largest workable opponent count for a field of this size: never more
 * rivals than exist, and never an odd number of total match slots. Adding or
 * removing a team mid-setup can invalidate a previously fine config, and a
 * fixture that quietly comes back empty is far worse than one that shrinks.
 */
export function clampSwissOpponentCount(teamCount: number, opponentCount: number): number {
  let n = Math.min(Math.max(1, Math.floor(opponentCount)), teamCount - 1)
  if ((teamCount * n) % 2 !== 0) n -= 1
  return Math.max(0, n)
}
