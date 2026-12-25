import { ref, type Ref } from "vue"
import type { Tiebreaker, Tournament } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import { applyDrawRules, type DrawRulesOutcome } from "@/domain"

/**
 * `find the tournament, bail if it's gone` — the opening two lines of
 * almost every store action.
 */
export function makeWithTournament(tournaments: Ref<Tournament[]>) {
  return function withTournament<T>(id: string, fn: (t: Tournament) => T): T | undefined {
    const t = tournaments.value.find((x) => x.id === id)
    return t ? fn(t) : undefined
  }
}

/** The teams with these ids, in the club list's own order. */
export function teamsWithIds(teams: Team[], ids: string[]): Team[] {
  return teams.filter((t) => ids.includes(t.id))
}

/** The teams with these ids, in the order the ids are given. */
export function teamsInOrder(teams: Team[], ids: string[]): Team[] {
  return ids.map((id) => teams.find((t) => t.id === id)).filter((t) => t !== undefined)
}

/** Tournaments are seasons of one competition when they share a name. */
export function nextSeasonNumber(tournaments: Tournament[], name: string): number {
  const seasons = tournaments.filter((t) => t.name === name).map((t) => t.season)
  return Math.max(0, ...seasons) + 1
}

export interface ScoringOptions {
  tiebreaker?: Tiebreaker
  winPoints?: number
  drawPoints?: number
  lossPoints?: number
}

/** Copies the scoring rules that are set; the rest stay at the app's defaults. */
export function applyScoring(t: Tournament, from: ScoringOptions) {
  if (from.tiebreaker) t.tiebreaker = from.tiebreaker
  if (from.winPoints !== undefined) t.winPoints = from.winPoints
  if (from.drawPoints !== undefined) t.drawPoints = from.drawPoints
  if (from.lossPoints !== undefined) t.lossPoints = from.lossPoints
}

/**
 * The store returns `{ ...crud, ...bracket, ... }`. A spread silently
 * lets a later slice shadow an earlier one, so two slices exporting the
 * same action name would half-work in a way that's miserable to trace.
 * Fail loudly in dev instead.
 */
export function assertNoSliceCollisions(slices: Record<string, object>) {
  const seen = new Map<string, string>()
  const clashes: string[] = []

  for (const [sliceName, slice] of Object.entries(slices)) {
    for (const key of Object.keys(slice)) {
      const owner = seen.get(key)
      if (owner) clashes.push(`"${key}" is exported by both ${owner} and ${sliceName}`)
      else seen.set(key, sliceName)
    }
  }

  if (clashes.length) {
    throw new Error(`Tournament store slices collide:\n  ${clashes.join("\n  ")}`)
  }
}

/**
 * Apply a tournament's per-team power deltas. Simulation reads power
 * through this so a tournament-local handicap never mutates the team
 * record itself. Was duplicated verbatim in the groups and league slices.
 */
export function adjustedTeams(teams: Team[], t: Tournament): Team[] {
  const adj = t.teamPowerAdjustments
  if (!adj || Object.keys(adj).length === 0) return teams
  return teams.map((team) => {
    const delta = adj[team.id] ?? 0
    return delta === 0 ? team : { ...team, power: Math.max(1, Math.min(100, team.power + delta)) }
  })
}

/**
 * The tournament whose draw rules could not all be met by the last automatic
 * draw, for the detail page to say so once. A plain ref beside the store
 * rather than store state: it is a one-off notice, never persisted, and the
 * slices that draw have no other channel back to the page.
 */
export const drawRulesNotice = ref<string | null>(null)

/** Bring an automatic draw in line with the tournament's draw rules, noting when it can't be. */
export function enforceDrawRules(t: Tournament, teams: Team[]): DrawRulesOutcome {
  if (!t.drawRules) return "ok"
  const outcome = applyDrawRules(t, teams)
  if (outcome === "impossible") drawRulesNotice.value = t.id
  return outcome
}
