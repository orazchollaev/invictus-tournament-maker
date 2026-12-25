import type { Ref } from "vue"
import type { CompetitionLink, Tournament } from "@/domain/types/tournament"
import { normalizeLinks } from "@/domain"
import { makeWithTournament } from "./helpers"

/** Linked competitions: which places of other competitions feed this one's next season. */
export function useLinkActions(tournaments: Ref<Tournament[]>) {
  const withTournament = makeWithTournament(tournaments)

  function setCompetitionLinks(tournamentId: string, links: CompetitionLink[]) {
    withTournament(tournamentId, (t) => {
      // A competition cannot feed itself: its own seasons share its name.
      const clean = normalizeLinks(links).filter((l) => l.source !== t.name)
      if (clean.length) t.links = clean
      else delete t.links
    })
  }

  return { setCompetitionLinks }
}
