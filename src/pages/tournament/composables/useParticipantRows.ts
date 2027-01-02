import { computed, ref, type Ref } from "vue"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import { playedMatches } from "@/domain"
import { resultScore } from "../utils/participants/formatters"
import { buildFinishContext, buildRow } from "../utils/participants/rowBuilders"
import { type ParticipantRow, type SortKey, type TeamStats } from "../utils/participants/types"
import { useRawTournament } from "@/data/tournament/useRawTournament"

export function useParticipantRows(tournament: Ref<Tournament>, teams: Ref<Team[]>) {
  const rawOf = useRawTournament()
  const sortKey = ref<SortKey>("result")

  const statsByTeam = computed(() => {
    const map = new Map<string, TeamStats>()

    function get(id: string): TeamStats {
      let s = map.get(id)
      if (!s) {
        s = { played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0 }
        map.set(id, s)
      }
      return s
    }

    for (const entry of playedMatches(rawOf(tournament.value))) {
      // The third-place match has never counted towards these tallies.
      if (entry.source.kind === "third-place") continue
      const h = get(entry.homeId!)
      const a = get(entry.awayId!)
      const hg = entry.result!.home
      const ag = entry.result!.away

      h.played++
      a.played++
      h.gf += hg
      h.ga += ag
      a.gf += ag
      a.ga += hg

      if (hg > ag) {
        h.wins++
        a.losses++
      } else if (ag > hg) {
        a.wins++
        h.losses++
      } else {
        h.draws++
        a.draws++
      }
    }

    return map
  })

  const rows = computed<ParticipantRow[]>(() => {
    const ctx = buildFinishContext(tournament.value)
    return teams.value
      .filter((t) => tournament.value.teamIds.includes(t.id))
      .map((team) => buildRow(ctx, team, statsByTeam.value.get(team.id)))
  })

  /** Best first, whatever it is sorted by. */
  const sortedRows = computed<ParticipantRow[]>(() =>
    [...rows.value].sort((a, b) => {
      switch (sortKey.value) {
        case "power":
          return b.team.power - a.team.power
        case "gf":
          return b.stats.gf - a.stats.gf
        case "gd":
          return b.stats.gf - b.stats.ga - (a.stats.gf - a.stats.ga)
        default:
          return resultScore(a) - resultScore(b) || b.team.power - a.team.power
      }
    })
  )

  return { sortKey, sortedRows }
}
