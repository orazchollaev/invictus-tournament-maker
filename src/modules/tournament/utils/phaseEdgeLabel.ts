// modules/tournament/utils/phaseEdgeLabel.ts
import type { PhaseEdge, TournamentPhase } from "@/modules/tournament/types"
import { edgeRange, playoffWinnerCount } from "@/engine"

type Translate = (key: string, params?: Record<string, unknown>) => string

/**
 * What a connection carries, in words — shared by the canvas line and the
 * connection list so the two never describe the same edge differently.
 *
 * - A group phase decides who advances in its own settings, so its edge shows
 *   the count rather than a range the user cannot edit there.
 * - A play-off produces two sets, its winners and its losers, so an edge that
 *   carries exactly one of them is named as such.
 * - Anything else is a run of finishing places.
 */
export function phaseEdgeLabel(
  t: Translate,
  edge: PhaseEdge,
  source: TournamentPhase | undefined,
  sourceIntake: number
): string {
  const { fromRank, toRank } = edgeRange(edge, source, sourceIntake)
  if (source?.kind === "group") {
    return t("tournament.phases.edge.teams", { count: toRank })
  }
  if (source?.kind === "playoff") {
    const winners = playoffWinnerCount(source, sourceIntake)
    if (edge.carries === "winners" || (fromRank === 1 && toRank === winners)) {
      return t("tournament.phases.edge.winners", { count: winners })
    }
    if (edge.carries === "losers" || (fromRank === winners + 1 && toRank === sourceIntake)) {
      return t("tournament.phases.edge.losers", { count: sourceIntake - winners })
    }
  }
  if (fromRank === toRank) {
    return t("tournament.phases.edge.single", { rank: fromRank })
  }
  return t("tournament.phases.edge.range", { from: fromRank, to: toRank })
}
