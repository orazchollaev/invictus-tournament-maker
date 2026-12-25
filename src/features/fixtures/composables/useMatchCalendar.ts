import { computed } from "vue"
import { calendarByMatch, forEachMatch, type CalendarEntry } from "@/domain"
import { useTournamentStore } from "@/data/tournament/store"
import type { Tournament } from "@/domain/types/tournament"
import { useRawTournament } from "@/data/tournament/useRawTournament"

const NO_CALENDAR = new Map<string, CalendarEntry>()

/** Whether any match carries a date or venue set by hand. */
function hasHandSetCalendar(t: Tournament): boolean {
  let found = false
  forEachMatch(t, ({ match }) => {
    if (!found && (match.date || match.venue)) found = true
  })
  return found
}

/** Date and venue of every match, by match id. Empty when the tournament has neither. */
export function useMatchCalendar(tournament: () => Tournament) {
  const store = useTournamentStore()
  const rawOf = useRawTournament()

  // Rebuilt per store revision from the plain object, not per field through the
  // proxies; and not at all for the common tournament with no dates anywhere.
  return computed(() => {
    // A phase view carries the tournament id, but the calendar counts matchdays
    // across the whole tournament, so it reads the stored record.
    const t = rawOf(store.getById(tournament().id) ?? tournament())
    if (!t.schedule && !hasHandSetCalendar(t)) return NO_CALENDAR
    return calendarByMatch(t)
  })
}
