// modules/tournament/utils/managerOpponent.ts
//
// What the manager can know about the side he plays next.
import {
  DEFAULT_STYLE,
  isBye,
  playedMatches,
  teamFormation,
  unavailablePlayersByMatch,
  type LiveTactics,
  type MatchEntry,
} from "@/domain"
import type { Player } from "@/domain/types/player"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import { legOf } from "./managerFixtures"

/** Recent matches shown, oldest first. */
const FORM_LENGTH = 5

export interface FormEntry {
  outcome: "win" | "draw" | "loss"
  goalsFor: number
  goalsAgainst: number
}

export interface OpponentReport {
  tactics: LiveTactics
  form: FormEntry[]
  /** Its strongest available player. */
  keyPlayer: Player | null
  /** Players hurt too badly to face the manager. */
  missing: Player[]
}

/** Where a club without a coach sets up from is what the match itself uses. */
export function opponentTactics(team: Team): LiveTactics {
  return { formation: teamFormation(team), style: team.coach?.style ?? DEFAULT_STYLE }
}

function formOf(t: Tournament, teamId: string): FormEntry[] {
  return playedMatches(t)
    .filter((e) => !isBye(e) && (e.homeId === teamId || e.awayId === teamId))
    .slice(-FORM_LENGTH)
    .map(({ homeId, result }) => {
      const home = homeId === teamId
      const goalsFor = home ? result!.home : result!.away
      const goalsAgainst = home ? result!.away : result!.home
      const outcome = goalsFor === goalsAgainst ? "draw" : goalsFor > goalsAgainst ? "win" : "loss"
      return { outcome, goalsFor, goalsAgainst }
    })
}

export function opponentReport(
  t: Tournament,
  fixture: MatchEntry,
  team: Team,
  squad: Player[]
): OpponentReport {
  const availability = unavailablePlayersByMatch(t).get(`${fixture.match.id}:${legOf(fixture)}`)
  const out = new Set(
    fixture.homeId === team.id ? availability?.unavailableHomeIds : availability?.unavailableAwayIds
  )
  const available = squad.filter((p) => !out.has(p.id))
  return {
    tactics: opponentTactics(team),
    form: formOf(t, team.id),
    keyPlayer: available.length ? available.reduce((a, b) => (b.power > a.power ? b : a)) : null,
    missing: squad.filter((p) => out.has(p.id)),
  }
}
