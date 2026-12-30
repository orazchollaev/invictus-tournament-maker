import { groupSeasons } from "@/domain"
import type { Tournament } from "@/domain/types/tournament"

export interface Series {
  name: string
  seasons: number
  /** The newest season, which stands for the series. */
  latest: Tournament
  /** Winners of the finished seasons, newest first. */
  champions: string[]
}

/** Every tournament once, with its seasons summed up. */
export function buildSeries(
  tournaments: Tournament[],
  isFinished: (t: Tournament) => boolean
): Series[] {
  return groupSeasons(tournaments).map((seasons) => ({
    name: seasons[0].name,
    seasons: seasons.length,
    latest: seasons[0],
    champions: seasons.flatMap((s) => (s.winnerId && isFinished(s) ? [s.winnerId] : [])),
  }))
}
