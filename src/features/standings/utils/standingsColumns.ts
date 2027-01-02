import type { GroupStanding } from "@/domain/types/tournament"

/** The numbers one line of a standings table carries, whatever table it is in. */
export type StandingsRow = Pick<
  GroupStanding,
  "teamId" | "played" | "won" | "drawn" | "lost" | "gf" | "ga" | "gd" | "pts"
>

/**
 * `key` is the field on the standings row, `abbrKey` the i18n key of the column header, and
 * `titleKey` the i18n key for its tooltip.
 */
export interface StandingsColumn {
  key: Exclude<keyof StandingsRow, "teamId">
  abbrKey: string
  titleKey: string
  /** Left off a phone and out of group cards; a tap on the row shows it. */
  wide?: boolean
}

export const STANDINGS_COLUMNS: StandingsColumn[] = [
  { key: "played", abbrKey: "history.table.playedShort", titleKey: "history.table.played" },
  { key: "won", abbrKey: "participants.wins", titleKey: "history.table.won", wide: true },
  { key: "drawn", abbrKey: "participants.draws", titleKey: "history.table.drawn", wide: true },
  { key: "lost", abbrKey: "participants.losses", titleKey: "history.table.lost", wide: true },
  { key: "gf", abbrKey: "participants.gf", titleKey: "history.table.goalsFor", wide: true },
  { key: "ga", abbrKey: "participants.ga", titleKey: "history.table.goalsAgainst", wide: true },
  { key: "gd", abbrKey: "participants.gd", titleKey: "history.table.goalDiff" },
  { key: "pts", abbrKey: "history.table.pointsShort", titleKey: "history.table.points" },
]

/** Signed goal difference, the way every table shows it. */
export function formatGoalDiff(gd: number): string {
  return gd > 0 ? `+${gd}` : `${gd}`
}
