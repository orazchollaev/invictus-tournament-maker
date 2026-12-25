// modules/ranking/store.ts
//
// The Elo table, derived and never stored: it is replayed from every
// tournament's match history whenever that history changes (domain/season/elo.ts),
// so a corrected or cleared result can never leave a stale delta behind.
//
// "Changes" is read off the tournament store's per-tournament revision, which
// every action bumps once, rather than by walking the tournaments through
// their proxies — the replay itself then reads the raw objects.
import { defineStore } from "pinia"
import { computed, toRaw } from "vue"
import { computeEloRatings, eloPowerShift, type EloRow } from "@/domain"
import { useTournamentStore } from "@/modules/tournament/store"
import { useTeamsStore } from "@/modules/teams/store"

export const useRankingStore = defineStore(
  "ranking",
  () => {
    const tournamentStore = useTournamentStore()
    const teamsStore = useTeamsStore()

    const historyKey = computed(
      () =>
        tournamentStore.tournaments
          .map((t) => `${t.id}:${tournamentStore.revision(t.id)}`)
          .join("|") +
        "#" +
        teamsStore.teams.map((t) => `${t.id}:${t.power}`).join("|")
    )

    const table = computed<Map<string, EloRow>>(() => {
      void historyKey.value
      return computeEloRatings(toRaw(tournamentStore.tournaments), toRaw(teamsStore.teams))
    })

    /** Best first; ties by name so the order is stable. */
    const ranked = computed(() => {
      const names = new Map(teamsStore.teams.map((t) => [t.id, t.name]))
      return [...table.value.values()].sort(
        (a, b) =>
          b.rating - a.rating ||
          (names.get(a.teamId) ?? "").localeCompare(names.get(b.teamId) ?? "")
      )
    })

    function rowOf(teamId: string): EloRow | undefined {
      return table.value.get(teamId)
    }

    /** What dynamic power adds to a team's static power. */
    function powerShift(teamId: string): number {
      return eloPowerShift(table.value.get(teamId))
    }

    return { table, ranked, rowOf, powerShift }
  },
  // Derived from the tournaments on every read; nothing of its own to persist.
  { persistedState: { persist: false } }
)
