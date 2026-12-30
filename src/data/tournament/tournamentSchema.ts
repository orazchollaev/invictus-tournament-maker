// data/tournament/tournamentSchema.ts
//
// What comes back out of IndexedDB is not a Tournament. It is whatever some
// earlier build of the app wrote, possibly half-written, possibly hand-edited,
// possibly truncated by a browser that ran out of quota mid-write. The type
// says Tournament because a cast said so.
//
// Every crash-on-launch this app has had came from that gap: one record with a
// missing `rounds` array, or an index that no longer parses, and the whole
// hydrate rejected — a blank screen with the data still sitting on disk. So
// nothing reaches the store without coming through here first.
//
// Two rules:
//   - Repair what can be repaired. A missing optional container is just an
//     absent container; a missing `rounds` is an empty one.
//   - Drop what cannot. One unreadable tournament is a recoverable loss; a
//     tournament that renders as undefined halfway down a template is not.
import type {
  TournamentFormat,
  ManagerState,
  ManagerLineupSlot,
  Tournament,
  LeagueTier,
  TournamentPredictions,
  TransferDeal,
} from "@/domain/types/tournament"
import {
  isObject,
  str,
  arr,
  strOrNull,
  num,
  stringArray,
  numberRecord,
} from "@/data/tournament/schema/readers"
import type { Formation, PlayStyle } from "@/domain/types/team"
import {
  FORMATION_LIST,
  DEFAULT_FORMATION,
  PLAY_STYLES,
  DEFAULT_STYLE,
  normalizeTiebreaker,
} from "@/domain"
import { type PlayerPosition, PLAYER_POSITIONS } from "@/domain/types/player"
import { reconcileLineupSlots } from "@/domain/manager/managerLineup"
import {
  normalizeRounds,
  normalizeGroups,
  normalizeLeague,
  normalizeTier,
  normalizeMatch,
} from "@/data/tournament/schema/fixtures"
import { normalizePhaseGraph } from "@/data/tournament/schema/phases"
import { normalizeSchedule } from "@/domain/season/schedule"
import { normalizeLinks } from "@/domain/season/competitionLinks"
import { normalizePicks } from "@/domain/season/predictions"

const FORMATS: TournamentFormat[] = ["bracket", "group+bracket", "league", "swiss", "custom"]

/**
 * The managed side, or undefined when there isn't a usable one.
 *
 * Two things have to be true for the rest of the app, and neither was checked
 * while this rode the passthrough list. A `teamId` outside `teamIds` makes
 * every "is this my match?" check silently false and locks bulk simulation out
 * of nothing. A `formation` outside `FORMATIONS` is worse: `FORMATIONS[value]`
 * is then `undefined` and the first read of a slot count throws, which is a
 * blank manager tab rather than a degraded one. Both are unrepairable as
 * written and both have an obvious floor — drop the manager for the first,
 * fall back to the default shape for the second.
 *
 * The lineup is reshaped onto whatever formation survives, so its length
 * always matches the formation's slot count, which is the invariant every
 * pitch renderer indexes against.
 */
function normalizeManager(value: unknown, teamIds: string[]): ManagerState | undefined {
  if (!isObject(value)) return undefined
  const teamId = str(value.teamId)
  if (!teamId || !teamIds.includes(teamId)) return undefined

  const formationRaw = str(value.formation) as Formation | undefined
  const formation =
    formationRaw && FORMATION_LIST.includes(formationRaw) ? formationRaw : DEFAULT_FORMATION

  const styleRaw = str(value.style) as PlayStyle | undefined
  const style = styleRaw && PLAY_STYLES.includes(styleRaw) ? styleRaw : DEFAULT_STYLE

  const slots = arr(value.lineup)
    .map((slot): ManagerLineupSlot | null => {
      if (!isObject(slot)) return null
      const position = str(slot.position) as PlayerPosition | undefined
      if (!position || !PLAYER_POSITIONS.includes(position)) return null
      return { position, playerId: strOrNull(slot.playerId) }
    })
    .filter((slot): slot is ManagerLineupSlot => slot !== null)

  return {
    teamId,
    formation,
    style,
    startedAt: num(value.startedAt, Date.now()),
    lineup: reconcileLineupSlots(slots, formation),
  }
}

/**
 * Turns one stored record into a Tournament, or null when it cannot be one.
 *
 * Null is returned only for the identity fields — without an id the record
 * cannot be addressed, saved or deleted, and without a known format nothing
 * downstream knows how to draw it. Everything else is repaired.
 */
export function normalizeTournament(raw: unknown): Tournament | null {
  if (!isObject(raw)) return null
  const id = str(raw.id)
  if (!id) return null
  const format = str(raw.format) as TournamentFormat | undefined
  if (!format || !FORMATS.includes(format)) return null

  const tournament: Tournament = {
    id,
    name: str(raw.name) ?? "",
    season: Math.max(1, Math.round(num(raw.season, 1))),
    format,
    teamIds: stringArray(raw.teamIds),
    rounds: normalizeRounds(raw.rounds),
    winnerId: strOrNull(raw.winnerId),
    createdAt: num(raw.createdAt, Date.now()),
  }

  const groups = normalizeGroups(raw.groups)
  if (groups) tournament.groups = groups
  if (raw.groupsDone !== undefined) tournament.groupsDone = raw.groupsDone === true
  if (raw.qualifiersPerGroup !== undefined) {
    tournament.qualifiersPerGroup = Math.max(1, Math.round(num(raw.qualifiersPerGroup, 2)))
  }
  if (raw.wildcardCount !== undefined) {
    tournament.wildcardCount = Math.max(0, Math.round(num(raw.wildcardCount, 0)))
  }

  if (raw.league !== undefined) {
    const league = normalizeLeague(raw.league)
    if (league) tournament.league = league
  }
  if (Array.isArray(raw.tiers)) {
    const tiers = raw.tiers
      .map((tier, i) => normalizeTier(tier, i))
      .filter((tier): tier is LeagueTier => tier !== null)
    if (tiers.length) tournament.tiers = tiers
  }

  const thirdPlace = normalizeMatch(raw.thirdPlaceMatch)
  if (thirdPlace) tournament.thirdPlaceMatch = thirdPlace
  // Only ever true alongside a real tie — the bracket panel reads the flag to
  // decide whether to render the match at all.
  tournament.hasThirdPlace = raw.hasThirdPlace === true && !!thirdPlace

  const graph = normalizePhaseGraph(raw)
  if (graph.phases) tournament.phases = graph.phases
  if (graph.phaseEdges) tournament.phaseEdges = graph.phaseEdges

  // Passed through untouched: presentation and configuration fields that are
  // already read with a default at every use site, so a wrong one degrades to
  // that default instead of throwing.
  const passthrough = [
    "playoffSeedMode",
    "drawType",
    "groupLegMode",
    "knockoutLegMode",
    "finalLegMode",
    "roundLegModes",
    "thirdPlaceLegMode",
    "doubleElim",
    "leaguePlayoff",
    "swiss",
    "promotionCount",
    "promotionPlayoffSize",
    "winPoints",
    "drawPoints",
    "lossPoints",
  ] as const
  for (const key of passthrough) {
    if (raw[key] !== undefined) (tournament as unknown as Record<string, unknown>)[key] = raw[key]
  }

  // Unset follows the app-wide setting; the two presets older builds saved
  // are read as the ordered list they meant.
  if (raw.tiebreaker !== undefined) tournament.tiebreaker = normalizeTiebreaker(raw.tiebreaker)

  // Unset means "follow the app-wide setting", so a missing or broken value
  // is dropped rather than replaced with a number that would pin it.
  if (typeof raw.homeAdvantage === "number" && Number.isFinite(raw.homeAdvantage)) {
    tournament.homeAdvantage = Math.max(0, Math.min(20, Math.round(raw.homeAdvantage)))
  }
  if (raw.neutralFinal === true) tournament.neutralFinal = true
  if (raw.autoTransfers === true) tournament.autoTransfers = true
  if (raw.awayGoals === true) tournament.awayGoals = true
  // Drawing each round arrived in 4.4; older records follow the bracket path.
  if (raw.redrawRounds === true && !tournament.doubleElim) tournament.redrawRounds = true
  const drawRules = normalizeDrawRules(raw.drawRules)
  if (drawRules) tournament.drawRules = drawRules
  const schedule = normalizeSchedule(raw.schedule)
  if (schedule) tournament.schedule = schedule
  const predictions = readPredictions(raw.predictions, tournament.teamIds)
  if (predictions) tournament.predictions = predictions
  const links = normalizeLinks(raw.links)
  if (links.length) tournament.links = links
  const linked = stringArray(raw.linkedTeamIds).filter((id) => tournament.teamIds.includes(id))
  if (linked.length) tournament.linkedTeamIds = linked
  const color = str(raw.color)
  if (color && /^#[0-9a-f]{6}(\/#[0-9a-f]{6})?$/i.test(color)) tournament.color = color
  const transfers = normalizeTransfers(raw.transfers)
  if (transfers) tournament.transfers = transfers

  const pointAdj = numberRecord(raw.teamPointAdjustments)
  if (pointAdj) tournament.teamPointAdjustments = pointAdj
  const powerAdj = numberRecord(raw.teamPowerAdjustments)
  if (powerAdj) tournament.teamPowerAdjustments = powerAdj

  const manager = normalizeManager(raw.manager, tournament.teamIds)
  if (manager) tournament.manager = manager

  return tournament
}

/** Draw rules arrived in 4.4; a record without a category to read has none. */
function normalizeDrawRules(value: unknown): Tournament["drawRules"] {
  if (!isObject(value)) return undefined
  const categoryKey = str(value.categoryKey)
  if (!categoryKey) return undefined
  const limits = numberRecord(value.limits)
  const cleanLimits = limits
    ? Object.fromEntries(
        Object.entries(limits).map(([k, v]) => [k, Math.max(1, Math.round(v))] as const)
      )
    : undefined
  return {
    categoryKey,
    maxPerGroup: Math.max(1, Math.round(num(value.maxPerGroup, 1))),
    ...(cleanLimits && Object.keys(cleanLimits).length ? { limits: cleanLimits } : {}),
    ...(value.separateFirstRound === true ? { separateFirstRound: true } : {}),
  }
}

/** Picks naming teams outside the tournament lose those teams; empty friends are dropped. */
function readPredictions(value: unknown, teamIds: string[]): TournamentPredictions | undefined {
  if (!isObject(value)) return undefined
  const friends = arr(value.friends).flatMap((f) =>
    isObject(f) && str(f.name)
      ? [{ name: str(f.name)!.slice(0, 40), picks: normalizePicks(f.picks, teamIds) }]
      : []
  )
  return {
    picks: normalizePicks(value.picks, teamIds),
    ...(friends.length ? { friends } : {}),
  }
}

/** A deal missing any of its ids cannot be shown, so it is dropped. */
function normalizeTransfers(value: unknown): TransferDeal[] | undefined {
  if (!Array.isArray(value)) return undefined
  const deals = value.flatMap((d): TransferDeal[] => {
    if (!isObject(d)) return []
    const playerId = str(d.playerId)
    const toTeamId = str(d.toTeamId)
    const swappedId = str(d.swappedId)
    if (!playerId || !toTeamId || !swappedId) return []
    return [{ playerId, fromTeamId: str(d.fromTeamId) ?? "", toTeamId, swappedId }]
  })
  return deals.length ? deals : undefined
}

/** Parses and normalizes one stored JSON record. Never throws. */
export function parseStoredTournament(raw: unknown): Tournament | null {
  if (typeof raw !== "string") return normalizeTournament(raw)
  try {
    return normalizeTournament(JSON.parse(raw))
  } catch {
    return null
  }
}
