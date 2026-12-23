// Who reached the knockout, in finishing order, for drawing it by hand.
import { getLeaguePlayoffData } from "@/engine"
import type { Tournament } from "@/modules/tournament/types"

/** A place in the knockout: the team, and where in the earlier stage it finished. */
export interface QualifiedPlace {
  teamId: string
  /** 1-based finishing place, in its group or in the league table. */
  rank: number
  groupName?: string
  wildcard?: boolean
}

/** Every group's automatic places, then the best of the next-placed teams as wildcards. */
export function groupQualifiers(t: Tournament): QualifiedPlace[] {
  const groups = t.groups ?? []
  const perGroup = t.qualifiersPerGroup ?? 2
  const direct = groups.flatMap((group) =>
    group.standings
      .slice(0, perGroup)
      .map((s, i) => ({ teamId: s.teamId, rank: i + 1, groupName: group.name }))
  )
  const wildcards = groups
    .flatMap((group) => {
      const s = group.standings[perGroup]
      return s ? [{ s, groupName: group.name }] : []
    })
    .sort((a, b) => b.s.pts - a.s.pts || b.s.gd - a.s.gd || b.s.gf - a.s.gf)
    .slice(0, t.wildcardCount ?? 0)
    .map(({ s, groupName }) => ({
      teamId: s.teamId,
      rank: perGroup + 1,
      groupName,
      wildcard: true,
    }))
  return [...direct, ...wildcards]
}

/** The league places that lead to the play-off; the top division's when there are several. */
export function leagueQualifiers(t: Tournament): QualifiedPlace[] {
  const league = t.tiers?.length ? t.tiers[0].league : t.league
  const count = getLeaguePlayoffData(t)?.qualifierCount ?? 0
  return (league?.standings ?? [])
    .slice(0, count)
    .map((s, i) => ({ teamId: s.teamId, rank: i + 1 }))
}
