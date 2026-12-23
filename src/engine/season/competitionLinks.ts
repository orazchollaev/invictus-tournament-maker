// engine/season/competitionLinks.ts
//
// Linked competitions: "places x to y of competition A enter competition B".
// A league's top four into next season's continental cup, a qualifying
// group's winners into the finals. Links live on B, name A by its name (every
// season of a competition shares it) and are read when B's next season is
// built: the latest finished season of A supplies the teams.
//
// Modelled on the custom format's phase entrants: a rank range out of one
// finished standing, carried into a field that is drawn afterwards.
import type { CompetitionLink, Tournament, TournamentPhase } from "@/modules/tournament/types"
import { entryFieldIds } from "@/engine/phases/advance"
import { phaseStandingIds } from "@/engine/phases/qualifiers"
import { topoOrder } from "@/engine/phases/graph"

/** Places a single link may carry; a fixed cap keeps a typo from flooding a field. */
export const MAX_LINK_PLACES = 64

/** The standing of one fixed container, read through the phase ranking helpers. */
function containerOrder(t: Tournament, part: "knockout" | "groups" | "league"): string[] {
  const phase = {
    kind: part === "knockout" ? "knockout" : part === "groups" ? "group" : "league",
    config: { kind: "knockout", knockout: { doubleElim: !!t.doubleElim } },
    groups: part === "groups" ? t.groups : undefined,
    league: part === "league" ? t.league : undefined,
    rounds: part === "knockout" ? t.rounds : undefined,
    thirdPlaceMatch: part === "knockout" ? t.thirdPlaceMatch : undefined,
  } as unknown as TournamentPhase
  return phaseStandingIds(phase)
}

/**
 * Every team of a finished season in final order, best first: how far each
 * got in the deciding stage, then the earlier stage's table for the rest,
 * then anyone left in entry order.
 */
export function finalRanking(t: Tournament): string[] {
  const parts: string[][] = []
  if (t.format === "custom") {
    const phases = topoOrder(t.phases ?? [], t.phaseEdges ?? []) ?? t.phases ?? []
    const final = phases.filter((p) => p.isFinal)
    const rest = phases.filter((p) => !p.isFinal).reverse()
    for (const p of [...final, ...rest]) parts.push(phaseStandingIds(p))
  } else if (t.tiers?.length) {
    if (t.rounds.length) parts.push(containerOrder(t, "knockout"))
    for (const tier of t.tiers) parts.push(tier.league.standings.map((s) => s.teamId))
  } else {
    if (t.rounds.length) parts.push(containerOrder(t, "knockout"))
    if (t.groups?.length) parts.push(containerOrder(t, "groups"))
    if (t.league) parts.push(t.league.standings.map((s) => s.teamId))
  }
  parts.push(t.teamIds)

  const seen = new Set<string>()
  const out: string[] = []
  for (const id of parts.flat()) {
    if (!seen.has(id)) {
      seen.add(id)
      out.push(id)
    }
  }
  if (t.winnerId && out[0] !== t.winnerId) {
    out.splice(out.indexOf(t.winnerId), 1)
    out.unshift(t.winnerId)
  }
  return out
}

/** The latest finished season of a competition, by name. */
export function latestFinishedSeason(
  name: string,
  tournaments: Tournament[]
): Tournament | undefined {
  return tournaments
    .filter((t) => t.name === name && t.winnerId)
    .reduce<Tournament | undefined>(
      (best, t) => (!best || t.season > best.season ? t : best),
      undefined
    )
}

/** The teams a set of links brings in, in link order, without repeats. */
export function linkedEntrants(links: CompetitionLink[], tournaments: Tournament[]): string[] {
  const out: string[] = []
  for (const link of links) {
    const source = latestFinishedSeason(link.source, tournaments)
    if (!source) continue
    const ranking = finalRanking(source)
    for (const id of ranking.slice(link.fromRank - 1, link.toRank)) {
      if (!out.includes(id)) out.push(id)
    }
  }
  return out
}

/** What one source competition sends: from which season, and whether a newer one is still running. */
export interface LinkIntake {
  source: string
  /** The finished season the teams come from; undefined when there is none. */
  season?: number
  teamIds: string[]
  /**
   * A later season of the source exists but has no winner yet, so the teams
   * come from the one before it — worth saying, since it is easy to miss.
   */
  unfinishedSeason?: number
}

/** The links' intake grouped by source competition, in link order. */
export function linkIntakes(links: CompetitionLink[], tournaments: Tournament[]): LinkIntake[] {
  const out: LinkIntake[] = []
  const rankings = new Map<string, string[]>()
  for (const link of links) {
    let intake = out.find((x) => x.source === link.source)
    if (!intake) {
      const finished = latestFinishedSeason(link.source, tournaments)
      const running = tournaments
        .filter((t) => t.name === link.source && !t.winnerId)
        .reduce((max, t) => Math.max(max, t.season), 0)
      intake = {
        source: link.source,
        season: finished?.season,
        teamIds: [],
        unfinishedSeason: running > (finished?.season ?? 0) ? running : undefined,
      }
      out.push(intake)
      if (finished) rankings.set(link.source, finalRanking(finished))
    }
    for (const id of rankings.get(link.source)?.slice(link.fromRank - 1, link.toRank) ?? []) {
      if (!intake.teamIds.includes(id)) intake.teamIds.push(id)
    }
  }
  return out
}

/**
 * Next season's field: this season's, less the teams that only got in through
 * a link last time, plus whoever the links bring in now.
 */
export function applyLinkedEntrants(
  currentIds: string[],
  previousLinked: string[] | undefined,
  linked: string[]
): string[] {
  const dropped = new Set(previousLinked ?? [])
  const base = currentIds.filter((id) => !dropped.has(id))
  return [...base, ...linked.filter((id) => !base.includes(id))]
}

/**
 * The field next season starts from: this season's (a custom tournament's
 * entry field), with the links applied when there are any. Every new-season
 * flow reads it, so the ceremony, a hand-picked list and an automatic draw
 * all start from the same teams.
 */
export function nextSeasonField(t: Tournament, tournaments: Tournament[]): string[] {
  const base = t.format === "custom" ? entryFieldIds(t) : [...t.teamIds]
  if (!t.links?.length) return base
  const others = tournaments.filter((x) => x.name !== t.name)
  return applyLinkedEntrants(base, t.linkedTeamIds, linkedEntrants(t.links, others))
}

/** Links read from storage or a form: broken ranges dropped, ranges ordered and capped. */
export function normalizeLinks(value: unknown): CompetitionLink[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((raw): CompetitionLink[] => {
    if (!raw || typeof raw !== "object") return []
    const r = raw as Record<string, unknown>
    const from = Math.round(Number(r.fromRank))
    const to = Math.round(Number(r.toRank))
    if (typeof r.id !== "string" || typeof r.source !== "string" || !r.source.trim()) return []
    if (!Number.isFinite(from) || !Number.isFinite(to)) return []
    const lo = Math.max(1, Math.min(from, to))
    const hi = Math.min(lo + MAX_LINK_PLACES - 1, Math.max(from, to))
    return [{ id: r.id, source: r.source, fromRank: lo, toRank: hi }]
  })
}
