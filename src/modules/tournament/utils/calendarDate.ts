/** A calendar date (yyyy-mm-dd) for display, read in UTC so no time zone moves it a day. */
export function formatCalendarDate(iso: string, locale: string, withYear = true): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  })
}
