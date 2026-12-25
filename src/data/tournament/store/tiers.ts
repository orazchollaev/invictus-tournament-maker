// data/tournament/store/tiers.ts
//
// The shape of a pyramid: how many divisions, and who goes up and down.
import type { Ref } from "vue"
import type { Tournament } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import { createMultiTierLeague, syncPromotionPlayoffs } from "@/domain"
import { makeWithTournament, teamsInOrder } from "./helpers"

export function useTierActions(tournaments: Ref<Tournament[]>, getTeams: () => Team[]) {
  const withTournament = makeWithTournament(tournaments)

  function setPromotionCount(tournamentId: string, count: number) {
    withTournament(tournamentId, (t) => {
      if (!t.tiers?.length) return
      t.promotionCount = Math.max(0, count)
      syncPromotionPlayoffs(t, getTeams())
    })
  }

  /** 0 turns the promotion play-offs off. */
  function setPromotionPlayoffSize(tournamentId: string, size: number) {
    withTournament(tournamentId, (t) => {
      if (!t.tiers?.length) return
      t.promotionPlayoffSize = Math.max(0, size)
      syncPromotionPlayoffs(t, getTeams())
    })
  }

  /** Splits the field into this many divisions again, the strongest teams in the first. */
  function rebuildTiers(tournamentId: string, newTierCount: number) {
    withTournament(tournamentId, (t) => {
      if (!t.tiers?.length) return
      const { playoff, league } = t.tiers[0]
      const sorted = teamsInOrder(getTeams(), t.teamIds).sort((a, b) => b.power - a.power)
      const base = Math.floor(sorted.length / newTierCount)
      const extra = sorted.length % newTierCount
      const tierDefs = Array.from({ length: newTierCount }, (_, i) => ({
        name: `Division ${i + 1}`,
        // The first divisions take the teams that do not divide evenly.
        teams: sorted.splice(0, base + (i < extra ? 1 : 0)),
      }))
      const fresh = createMultiTierLeague(
        t.name,
        tierDefs,
        t.season,
        league.legMode,
        t.promotionCount ?? 1
      )
      t.tiers = fresh.tiers
      t.teamIds = fresh.teamIds
      t.phases = undefined
      if (playoff && t.tiers?.length) t.tiers[0].playoff = { ...playoff, started: false }
      t.winnerId = null
    })
  }

  return { setPromotionCount, setPromotionPlayoffSize, rebuildTiers }
}
