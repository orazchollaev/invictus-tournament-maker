// engine/phases/buildPhase.ts
//
// Turning a phase's config and its teams into fixtures.
import type {
  GroupStanding,
  TournamentPhase,
  Group,
  League,
  Match,
  Round,
} from "@/modules/tournament/types"
import type { Team } from "@/modules/teams/types"
import { resolvePower } from "@/engine/core/power"
import { shuffle, groupName, uid } from "@/engine/core/utils"
import { buildGroupFixture } from "@/engine/formats/groups"
import { legModeToCount } from "@/engine/core/legs"
import { buildLeagueMatchdays } from "@/engine/formats/league"
import { buildSwissLeague } from "@/engine/formats/swiss"
import {
  seedPairOrder,
  buildBracketRounds,
  packDirectSlots,
  applyThirdPlaceLegMode,
  bracketOrder,
} from "@/engine/formats/bracket"
import { finalizeBracket } from "@/engine/formats/doubleElim"
import { updateThirdPlaceSlotsIn } from "@/engine/formats/knockoutOps"
import { knockoutHostOf } from "./phaseHosts"
import type { Pot, DrawPlan } from "@/engine/draw/drawCeremony"
import { isDoubleElimPhase, playoffRoundCount } from "./graph"

function zeroStandings(teamIds: string[]): GroupStanding[] {
  return teamIds.map((teamId) => ({
    teamId,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    gd: 0,
    pts: 0,
  }))
}

// ─── Building a phase ────────────────────────────────────────────

/**
 * The order a seeded draw places teams in, when the arriving order carries no
 * meaning of its own.
 *
 * Strongest first, then shuffled within each band of `bandSize`, which is what
 * makes a seeded group draw different every time while still spreading the
 * strong sides one per group. Without the shuffle a seeded entry phase produced
 * the identical groups every single season.
 */
function seededBands(ids: string[], teams: Team[], bandSize: number): string[] {
  const powerOf = new Map(teams.map((t) => [t.id, resolvePower(t)]))
  const sorted = [...ids].sort((a, b) => (powerOf.get(b) ?? 0) - (powerOf.get(a) ?? 0))
  const out: string[] = []
  for (let i = 0; i < sorted.length; i += bandSize) {
    out.push(...shuffle(sorted.slice(i, i + bandSize)))
  }
  return out
}

function buildGroupPhase(
  phase: TournamentPhase,
  ids: string[],
  teams: Team[],
  orderedIds?: string[],
  ranked = true
) {
  if (phase.config.kind !== "group") return
  const cfg = phase.config.group
  const groupCount = Math.max(1, Math.min(cfg.groupCount, Math.floor(ids.length / 2) || 1))
  // A drawn order wins outright — it is what the user just watched come out of
  // the pots, so re-shuffling it would make the ceremony a lie.
  //
  // Failing that: "random" shuffles. "seeded" spreads the strong sides one per
  // group, and what counts as strong depends on where the teams came from — a
  // previous phase handed them over in finishing order, which *is* the seeding,
  // while the entry field's order is just the order they were picked in and has
  // to be sorted by power first.
  const toPlace = orderedIds?.length
    ? orderedIds.filter((id) => ids.includes(id))
    : cfg.seedMode === "random"
      ? shuffle([...ids])
      : ranked
        ? [...ids]
        : seededBands(ids, teams, groupCount)
  const groups: Group[] = Array.from({ length: groupCount }, (_, g) => ({
    name: groupName(g),
    teamIds: [] as string[],
    matches: [],
    standings: [],
  }))
  toPlace.forEach((id, i) => groups[i % groupCount].teamIds.push(id))
  for (const group of groups) {
    group.matches = buildGroupFixture(group.teamIds, legModeToCount(cfg.legMode))
    group.standings = zeroStandings(group.teamIds)
  }
  phase.groups = groups
  phase.league = undefined
  phase.rounds = undefined
  phase.thirdPlaceMatch = undefined
}

function buildLeaguePhase(phase: TournamentPhase, ids: string[]) {
  if (phase.config.kind !== "league") return
  const cfg = phase.config.league
  const matchdays = buildLeagueMatchdays(ids, legModeToCount(cfg.legMode))
  const league: League = { matchdays, standings: zeroStandings(ids), legMode: cfg.legMode }
  phase.league = league
  phase.groups = undefined
  phase.rounds = undefined
  phase.thirdPlaceMatch = undefined
}

function buildSwissPhase(phase: TournamentPhase, ids: string[], teams: Team[]) {
  if (phase.config.kind !== "swiss") return
  const cfg = phase.config.swiss
  const pool = ids.map((id) => teams.find((t) => t.id === id)).filter((t): t is Team => !!t)
  phase.league = buildSwissLeague(pool, {
    opponentCount: cfg.opponentCount,
    potCount: cfg.potCount,
    balanceHomeAway: cfg.balanceHomeAway,
    seed: cfg.seed,
    legMode: cfg.legMode,
    drawType: cfg.potCount > 1 ? "seeded" : "random",
  })
  phase.groups = undefined
  phase.rounds = undefined
  phase.thirdPlaceMatch = undefined
}

function buildKnockoutPhase(
  phase: TournamentPhase,
  ids: string[],
  teams: Team[],
  orderedIds?: string[],
  ranked = true
) {
  if (phase.config.kind !== "knockout") return
  const cfg = phase.config.knockout
  const realCount = Math.max(2, ids.length)
  const size = Math.pow(2, Math.ceil(Math.log2(realCount)))
  const matchSlotCount = size / 2
  const byeCount = size - ids.length

  // A drawn order arrives bye-front, the layout packDirectSlots expects and the
  // one every other manual draw in the app produces — so it goes in untouched.
  //
  // Otherwise: seeded → byes to the best-placed arrivals, the rest paired
  // top-half vs bottom-half so rank 1 never meets rank 2 in round one; random →
  // shuffle. The same choice seedLeaguePlayoffBracket makes, for the same reason.
  const drawn = orderedIds?.filter((id) => ids.includes(id))
  // An unranked field (the entry phase) has to be sorted by power before it can
  // be seeded, and shuffled within each band so the draw is not the same one
  // every season — the same rule the seeded group draw above follows.
  const seedBase = ranked ? ids : seededBands(ids, teams, 2)
  const idsForSlots = drawn?.length
    ? drawn
    : cfg.seedMode === "random"
      ? shuffle([...ids])
      : [...seedBase.slice(0, byeCount), ...seedPairOrder(seedBase.slice(byeCount))]

  const rounds = buildBracketRounds(packDirectSlots(idsForSlots, byeCount, matchSlotCount, teams))
  // `phase.teamIds` is already the field being drawn; see buildPhase.
  const doubleElim = isDoubleElimPhase(phase)
  phase.rounds = finalizeBracket(
    rounds,
    {
      knockoutLegMode: cfg.knockoutLegMode,
      roundLegModes: cfg.roundLegModes,
      finalLegMode: cfg.finalLegMode,
      doubleElim,
      redrawRounds: !!cfg.redrawRounds,
    },
    teams
  )
  phase.groups = undefined
  phase.league = undefined

  if (cfg.hasThirdPlace && !doubleElim && rounds.length >= 2) {
    const match: Match = { id: uid(), homeId: null, awayId: null, result: null }
    applyThirdPlaceLegMode(match, { thirdPlaceLegMode: cfg.thirdPlaceLegMode })
    phase.thirdPlaceMatch = match
    updateThirdPlaceSlotsIn(knockoutHostOf(phase))
  } else {
    phase.thirdPlaceMatch = undefined
  }
}

/**
 * A seeded play-off's first-round order, as consecutive home/away pairs.
 *
 * The field splits into one *path* per survivor, each of 2^rounds teams. Seeds
 * are dealt into the paths in pots, snaking so no path is stacked — path one
 * gets the best and the worst, path two the second best and second worst, and
 * so on. Inside a path the usual bracket order applies, so its two strongest
 * sides can only meet in its last round. With a single round this is plainly
 * 1 v N, 2 v N-1.
 */
export function playoffSlotOrder(ids: string[], rounds: number): string[] {
  const pathSize = 2 ** Math.max(1, rounds)
  const paths = Math.floor(ids.length / pathSize)
  if (paths < 1) return [...ids]
  const seedsOf: string[][] = Array.from({ length: paths }, () => [])
  for (let pot = 0; pot < pathSize; pot++) {
    const members = ids.slice(pot * paths, (pot + 1) * paths)
    for (let k = 0; k < paths; k++) {
      const pick = pot % 2 === 0 ? members[k] : members[paths - 1 - k]
      if (pick) seedsOf[k].push(pick)
    }
  }
  const order = bracketOrder(pathSize)
  return seedsOf.flatMap((seeds) => order.map((i) => seeds[i]).filter((id): id is string => !!id))
}

function byPowerOf(ids: string[], teams: Team[]): string[] {
  const power = new Map(teams.map((tm) => [tm.id, resolvePower(tm)]))
  return [...ids].sort((a, b) => (power.get(b) ?? 0) - (power.get(a) ?? 0))
}

/**
 * The draw ceremony for a play-off phase: the pots it shows and the pairing it
 * reveals.
 *
 * The ceremony's own bracket plan pads the field to a power of two with byes,
 * and a play-off has none — so the pairing is worked out here, by the phase's
 * own rule, and the ceremony only reveals it. `ranked` as in buildPhase: false
 * for an entry phase, whose field has to be ordered by strength first.
 */
export function playoffPhaseDraw(
  phase: TournamentPhase,
  fieldIds: string[],
  teams: Team[],
  ranked = true
): { pots: Pot[]; plan: DrawPlan } {
  const random = phase.config.kind === "playoff" && phase.config.playoff.seedMode === "random"
  const ordered = ranked ? [...fieldIds] : byPowerOf(fieldIds, teams)
  const half = Math.ceil(ordered.length / 2)
  const pots: Pot[] = random
    ? [{ label: "Pot", teamIds: shuffle([...ordered]) }]
    : [
        { label: "Pot 1", teamIds: ordered.slice(0, half) },
        { label: "Pot 2", teamIds: ordered.slice(half) },
      ]
  const slots = random
    ? shuffle([...ordered])
    : playoffSlotOrder(ranked ? ordered : seededBands(fieldIds, teams, 2), playoffRoundCount(phase))
  const potOf = new Map(pots.flatMap((p, i) => p.teamIds.map((id) => [id, i] as const)))
  const sequence = slots.map((teamId, i) => ({
    teamId,
    potIdx: potOf.get(teamId) ?? 0,
    targetLabel: `Match ${Math.floor(i / 2) + 1}`,
  }))
  return { pots, plan: { sequence, orderedIds: slots } }
}

function playoffRoundName(ri: number, rounds: number): string {
  return rounds === 1 ? "Play-off" : `Play-off Round ${ri + 1}`
}

function buildPlayoffPhase(
  phase: TournamentPhase,
  ids: string[],
  teams: Team[],
  orderedIds?: string[],
  ranked = true
) {
  if (phase.config.kind !== "playoff") return
  const cfg = phase.config.playoff
  const rounds = playoffRoundCount(phase)

  // A drawn order is already the pairing — home, away, home, away — exactly as
  // the ceremony revealed it. Otherwise seeded pairs best with worst; random
  // shuffles and pairs in turn.
  const drawn = orderedIds?.filter((id) => ids.includes(id))
  // The seeding order is what the standing ranks survivors by, so it is the
  // field order the phase keeps — the arriving order when it means something,
  // strength otherwise.
  phase.teamIds = ranked ? [...ids] : byPowerOf(ids, teams)
  let slots: string[]
  if (drawn && drawn.length === ids.length) {
    slots = drawn
  } else if (cfg.seedMode === "random") {
    slots = shuffle([...ids])
  } else {
    slots = playoffSlotOrder(ranked ? [...ids] : seededBands(ids, teams, 2), rounds)
  }

  const double = cfg.legMode === "double"
  const match = (homeId: string | null, awayId: string | null): Match => ({
    id: uid(),
    homeId,
    awayId,
    result: null,
    ...(double ? { leg2Result: null } : {}),
  })

  const built: Round[] = []
  let ties = Math.floor(slots.length / 2)
  for (let ri = 0; ri < rounds && ties >= 1; ri++) {
    const matches =
      ri === 0
        ? Array.from({ length: ties }, (_, i) =>
            match(slots[i * 2] ?? null, slots[i * 2 + 1] ?? null)
          )
        : Array.from({ length: ties }, () => match(null, null))
    built.push({ name: playoffRoundName(ri, rounds), matches })
    ties = Math.floor(ties / 2)
  }
  phase.rounds = built
  phase.groups = undefined
  phase.league = undefined
  phase.thirdPlaceMatch = undefined
}

/**
 * Fills a phase's fixture from the teams that reached it. Mutates the phase in
 * place — the container arrays it writes are the ones every helper and the UI
 * then read.
 */
export function buildPhase(
  phase: TournamentPhase,
  ids: string[],
  teams: Team[],
  /** The order a draw ceremony produced, when one was run. */
  orderedIds?: string[],
  /**
   * Whether `ids` arrive in a meaningful order. True when a previous phase
   * handed them over in finishing order — that is the seeding, and re-sorting it
   * would throw away what the teams earned. False for the entry phase, whose
   * order is only the order the user ticked the boxes in.
   */
  ranked = true
) {
  phase.teamIds = [...ids]
  if (phase.kind === "group") buildGroupPhase(phase, ids, teams, orderedIds, ranked)
  else if (phase.kind === "league") buildLeaguePhase(phase, ids)
  else if (phase.kind === "swiss") buildSwissPhase(phase, ids, teams)
  else if (phase.kind === "playoff") buildPlayoffPhase(phase, ids, teams, orderedIds, ranked)
  else buildKnockoutPhase(phase, ids, teams, orderedIds, ranked)
  phase.status = "active"
}
