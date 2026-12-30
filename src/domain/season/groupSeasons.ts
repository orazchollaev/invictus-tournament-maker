import type { Tournament } from "@/domain/types/tournament"

/** The seasons of each tournament (they share its name), newest season first. */
export function groupSeasons(tournaments: Tournament[]): Tournament[][] {
  const byName = new Map<string, Tournament[]>()
  for (const tour of tournaments) {
    const seasons = byName.get(tour.name)
    if (seasons) seasons.push(tour)
    else byName.set(tour.name, [tour])
  }
  return [...byName.values()].map((seasons) =>
    seasons.sort((a, b) => b.season - a.season || b.createdAt - a.createdAt)
  )
}
