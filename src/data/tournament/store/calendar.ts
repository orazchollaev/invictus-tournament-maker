import type { Ref } from "vue"
import type { FixtureSchedule, Tournament } from "@/domain/types/tournament"
import { forEachMatch, isIsoDate, normalizeSchedule } from "@/domain"
import { makeWithTournament } from "./helpers"

/** The fixture calendar: the schedule dates derive from, and hand-set dates and venues. */
export function useCalendarActions(tournaments: Ref<Tournament[]>) {
  const withTournament = makeWithTournament(tournaments)

  /** Null clears the schedule: only hand-set dates are left. */
  function setSchedule(tournamentId: string, schedule: FixtureSchedule | null) {
    withTournament(tournamentId, (t) => {
      const next = schedule ? normalizeSchedule(schedule) : undefined
      if (next) t.schedule = next
      else delete t.schedule
    })
  }

  /** One match's own date and venue; an empty value goes back to the schedule. */
  function setMatchCalendar(
    tournamentId: string,
    matchId: string,
    date: string | null,
    venue: string | null
  ) {
    withTournament(tournamentId, (t) => {
      let done = false
      forEachMatch(t, (entry) => {
        if (done || entry.match.id !== matchId) return
        done = true
        const m = entry.match
        if (date && isIsoDate(date)) m.date = date
        else delete m.date
        const v = venue?.trim()
        if (v) m.venue = v.slice(0, 80)
        else delete m.venue
      })
    })
  }

  /** Drops every hand-set date and venue, so the whole calendar follows the schedule again. */
  function clearMatchCalendar(tournamentId: string) {
    withTournament(tournamentId, (t) => {
      forEachMatch(t, (entry) => {
        delete entry.match.date
        delete entry.match.venue
      })
    })
  }

  return { setSchedule, setMatchCalendar, clearMatchCalendar }
}
