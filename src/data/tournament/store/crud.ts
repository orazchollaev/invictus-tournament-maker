import type { Ref } from "vue"
import type {
  Tournament,
  LegMode,
  PhaseEdge,
  DrawType,
  Tiebreaker,
  KnockoutStage,
  TournamentPhase,
} from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import { dropSimResult } from "@/data/tournament/simulationCache"
import {
  createTournament,
  createLeague,
  createMultiTierLeague,
  createSwissTournament,
  isLeagueLike,
  isCustomFormat,
  createCustomTournament,
  entryPhases,
  resetPhase,
  clearPhaseResults,
  isCustomFinished,
  promotionPlayoffsDone,
  syncPromotionPlayoffs,
  settleKnockout,
  recalcStandings,
  recalcLeagueStandings,
} from "@/domain"
import type { CreateSwissOptions } from "@/domain"

export function deriveDrawType(seeded: boolean, orderedIds?: string[]): DrawType {
  if (orderedIds) return "manual"
  return seeded ? "seeded" : "random"
}

export function useCrudActions(
  tournaments: Ref<Tournament[]>,
  active: Ref<string | null>,
  getTeams: () => Team[],
  /**
   * Called for every tournament an action changed besides the one it was
   * called on. The store only tracks (and so only persists) that one, so a
   * change reaching further has to say so.
   */
  touchedOther: (id: string) => void = () => {}
) {
  function create(
    name: string,
    teamIds: string[],
    seeded = false,
    orderedIds?: string[],
    groupCount?: number,
    qualifiersPerGroup?: number,
    wildcardCount?: number,
    groupLegMode: LegMode = "single",
    knockoutLegMode: LegMode = "single",
    finalLegMode: LegMode = "single",
    tiebreaker?: Tiebreaker,
    winPoints?: number,
    drawPoints?: number,
    lossPoints?: number,
    roundLegModes?: Partial<Record<KnockoutStage, LegMode>>,
    thirdPlaceLegMode?: LegMode,
    doubleElim = false
  ): string {
    const allTeams = getTeams()
    const selected = allTeams.filter((t) => teamIds.includes(t.id))
    const season =
      tournaments.value
        .filter((t) => t.name === name)
        .reduce((max, t) => Math.max(max, t.season), 0) + 1
    const ordered = orderedIds
      ? (orderedIds.map((id) => allTeams.find((t) => t.id === id)).filter(Boolean) as Team[])
      : undefined
    const t = createTournament(
      name,
      selected,
      season,
      seeded,
      ordered,
      groupCount,
      qualifiersPerGroup,
      wildcardCount ?? 0,
      groupLegMode,
      knockoutLegMode,
      finalLegMode,
      roundLegModes,
      doubleElim
    )
    t.drawType = deriveDrawType(seeded, orderedIds)
    if (thirdPlaceLegMode) t.thirdPlaceLegMode = thirdPlaceLegMode
    if (tiebreaker) t.tiebreaker = tiebreaker
    if (winPoints !== undefined) t.winPoints = winPoints
    if (drawPoints !== undefined) t.drawPoints = drawPoints
    if (lossPoints !== undefined) t.lossPoints = lossPoints
    tournaments.value.push(t)
    active.value = t.id
    return t.id
  }

  function createLeagueTournament(
    name: string,
    teamIds: string[],
    legMode: LegMode = "single",
    tiebreaker?: Tiebreaker,
    winPoints?: number,
    drawPoints?: number,
    lossPoints?: number
  ): string {
    const allTeams = getTeams()
    const selected = allTeams.filter((t) => teamIds.includes(t.id))
    const season =
      tournaments.value
        .filter((t) => t.name === name)
        .reduce((max, t) => Math.max(max, t.season), 0) + 1
    const t = createLeague(name, selected, season, legMode)
    if (tiebreaker) t.tiebreaker = tiebreaker
    if (winPoints !== undefined) t.winPoints = winPoints
    if (drawPoints !== undefined) t.drawPoints = drawPoints
    if (lossPoints !== undefined) t.lossPoints = lossPoints
    tournaments.value.push(t)
    active.value = t.id
    return t.id
  }

  function createSwiss(name: string, teamIds: string[], opts: CreateSwissOptions): string {
    const allTeams = getTeams()
    const selected = allTeams.filter((t) => teamIds.includes(t.id))
    const season =
      tournaments.value
        .filter((t) => t.name === name)
        .reduce((max, t) => Math.max(max, t.season), 0) + 1
    const t = createSwissTournament(name, selected, season, opts)
    tournaments.value.push(t)
    active.value = t.id
    return t.id
  }

  /**
   * A custom tournament from a phase graph the user drew. The graph is
   * validated inside the factory, which returns null rather than a tournament
   * that cannot be played — so does this, and the caller keeps its button
   * disabled on the same check.
   */
  function createCustom(
    name: string,
    teamIds: string[],
    graph: { phases: TournamentPhase[]; phaseEdges: PhaseEdge[] },
    /** The order the entry phase's draw ceremony produced, when one was run. */
    entryOrderedIds?: string[]
  ): string | undefined {
    const allTeams = getTeams()
    const selected = allTeams.filter((t) => teamIds.includes(t.id))
    const season =
      tournaments.value
        .filter((t) => t.name === name)
        .reduce((max, t) => Math.max(max, t.season), 0) + 1
    const t = createCustomTournament(name, selected, {
      phases: graph.phases,
      phaseEdges: graph.phaseEdges,
      season,
      entryOrderedIds,
    })
    if (!t) return undefined
    tournaments.value.push(t)
    active.value = t.id
    return t.id
  }

  function setPromotionCount(tournamentId: string, count: number) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t || !t.tiers?.length) return
    t.promotionCount = Math.max(0, count)
    syncPromotionPlayoffs(t, getTeams())
  }

  /** 0 turns the promotion play-offs off. */
  function setPromotionPlayoffSize(tournamentId: string, size: number) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t || !t.tiers?.length) return
    t.promotionPlayoffSize = Math.max(0, size)
    syncPromotionPlayoffs(t, getTeams())
  }

  function rebuildTiers(tournamentId: string, newTierCount: number) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t || !t.tiers?.length) return
    const allTeams = getTeams()
    const legMode = t.tiers[0].league.legMode
    // Sort all teams by power descending — strongest go to Division 1
    const sorted = t.teamIds
      .map((id) => allTeams.find((tm) => tm.id === id))
      .filter(Boolean) as Team[]
    sorted.sort((a, b) => b.power - a.power)
    const n = sorted.length
    const base = Math.floor(n / newTierCount)
    const extra = n % newTierCount
    const tierDefs: Array<{ name: string; teams: Team[] }> = []
    let offset = 0
    for (let i = 0; i < newTierCount; i++) {
      const size = base + (i < extra ? 1 : 0)
      tierDefs.push({ name: `Division ${i + 1}`, teams: sorted.slice(offset, offset + size) })
      offset += size
    }
    const prevPlayoff = t.tiers[0]?.playoff
    const newT = createMultiTierLeague(t.name, tierDefs, t.season, legMode, t.promotionCount ?? 1)
    t.tiers = newT.tiers
    t.teamIds = newT.teamIds
    t.phases = undefined
    if (prevPlayoff && t.tiers?.length) t.tiers[0].playoff = { ...prevPlayoff, started: false }
    t.winnerId = null
  }

  function renameTournament(tournamentId: string, newName: string) {
    const trimmed = newName.trim()
    if (!trimmed) return
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t) return
    const oldName = t.name
    const touched = new Set<string>()
    for (const tr of tournaments.value) {
      if (tr.name === oldName) {
        tr.name = trimmed
        touched.add(tr.id)
      }
      // Links name their source competition, so they follow it to its new name.
      tr.links?.forEach((l) => {
        if (l.source !== oldName) return
        l.source = trimmed
        touched.add(tr.id)
      })
    }
    touched.delete(tournamentId)
    touched.forEach(touchedOther)
  }

  function remove(id: string) {
    tournaments.value = tournaments.value.filter((t) => t.id !== id)
    if (active.value === id) active.value = tournaments.value[0]?.id ?? null
    // Nothing else ever frees a parked Monte Carlo run, and a new tournament
    // could be handed the same id only by reusing it — either way it is not
    // this tournament's result any more.
    dropSimResult(id)
  }

  function getById(id: string) {
    return tournaments.value.find((t) => t.id === id)
  }

  function resetResults(tournamentId: string) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t) return
    if (isCustomFormat(t)) {
      // Only the entry phase keeps its field: every other phase was populated
      // from results that no longer exist, so it goes back to waiting for them.
      const entry = entryPhases(t.phases ?? [], t.phaseEdges ?? [])[0]
      for (const phase of t.phases ?? []) {
        if (phase === entry) continue
        // Passing the tournament takes the phase's direct entrants back out of
        // its field: they joined when the phase started, which is now undone.
        resetPhase(phase, t)
      }
      // The entry phase keeps the draw it was given and only loses its results —
      // rebuilding it would redraw the groups, which resetting results in every
      // other format does not do.
      if (entry) clearPhaseResults(entry)
      t.winnerId = null
      return
    }
    if (isLeagueLike(t)) {
      const winPts = t.winPoints ?? 3
      const drawPts = t.drawPoints ?? 1
      const lossPts = t.lossPoints ?? 0
      const adj = t.teamPointAdjustments
      if (t.tiers?.length) {
        for (const tier of t.tiers) {
          for (const matchday of tier.league.matchdays) {
            matchday.matches.forEach((m) => (m.result = null))
          }
          recalcLeagueStandings(tier.league, t.tiebreaker, winPts, drawPts, lossPts, adj)
        }
        if (t.tiers[0].playoff) t.tiers[0].playoff.started = false
        // Promotion play-offs were drawn from tables that no longer exist.
        t.phases = undefined
        t.rounds = []
        t.winnerId = null
        return
      }
      if (t.league) {
        for (const matchday of t.league.matchdays) {
          matchday.matches.forEach((m) => (m.result = null))
        }
        recalcLeagueStandings(t.league, t.tiebreaker, winPts, drawPts, lossPts, adj)
        if (t.leaguePlayoff) t.leaguePlayoff.started = false
        t.rounds = []
        t.winnerId = null
        return
      }
    }
    if (t.groups) {
      const winPts = t.winPoints ?? 3
      const drawPts = t.drawPoints ?? 1
      const lossPts = t.lossPoints ?? 0
      const adj = t.teamPointAdjustments
      for (const group of t.groups) {
        group.matches.forEach((m) => (m.result = null))
        recalcStandings(group, t.tiebreaker, winPts, drawPts, lossPts, adj)
      }
      t.groupsDone = false
    }
    for (let r = 0; r < t.rounds.length; r++) {
      for (const match of t.rounds[r].matches) {
        // A round-one bye is a walkover, not a played match: it keeps its
        // result so the bye team still advances when the bracket is replayed.
        const isBye = !match.homeId !== !match.awayId
        if (r === 0 && t.format === "bracket" && isBye) continue
        match.result = null
        if (match.leg2Result !== undefined) match.leg2Result = null
        if (r > 0 || t.format === "group+bracket") {
          match.homeId = null
          match.awayId = null
        }
      }
    }
    if (t.thirdPlaceMatch) {
      t.thirdPlaceMatch.homeId = null
      t.thirdPlaceMatch.awayId = null
      t.thirdPlaceMatch.result = null
      if (t.thirdPlaceMatch.leg2Result !== undefined) t.thirdPlaceMatch.leg2Result = null
    }
    if (t.format === "bracket") settleKnockout(t, getTeams())
    t.winnerId = null
  }

  function isTournamentFinished(tournamentId: string): boolean {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t) return false
    if (isCustomFormat(t)) return isCustomFinished(t)
    if (isLeagueLike(t)) {
      if (t.tiers?.length) {
        return (
          !!t.winnerId &&
          t.tiers.every((tier) =>
            tier.league.matchdays.every((md) => md.matches.every((m) => m.result !== null))
          ) &&
          promotionPlayoffsDone(t)
        )
      }
      return !!t.winnerId
    }
    if (t.groups) {
      for (const group of t.groups) {
        for (const match of group.matches) {
          if (!match.result) return false
        }
      }
    }
    for (const round of t.rounds) {
      for (const match of round.matches) {
        if (!match.homeId || !match.awayId) continue
        if (!match.result) return false
        if (match.leg2Result !== undefined && match.leg2Result === null) return false
      }
    }
    if (t.thirdPlaceMatch) {
      const m = t.thirdPlaceMatch
      if (m.homeId && m.awayId && (!m.result || m.leg2Result === null)) return false
    }
    return true && !!t.winnerId
  }

  function createMultiTierLeagueTournament(
    name: string,
    tierDefs: Array<{ name: string; teamIds: string[] }>,
    legMode: LegMode = "single",
    promotionCount = 1,
    tiebreaker?: Tiebreaker,
    winPoints?: number,
    drawPoints?: number,
    lossPoints?: number,
    promotionPlayoffSize = 0
  ): string {
    const allTeams = getTeams()
    const season =
      tournaments.value
        .filter((t) => t.name === name)
        .reduce((max, t) => Math.max(max, t.season), 0) + 1
    const resolvedTiers = tierDefs.map((td) => ({
      name: td.name,
      teams: allTeams.filter((t) => td.teamIds.includes(t.id)),
    }))
    const newT = createMultiTierLeague(
      name,
      resolvedTiers,
      season,
      legMode,
      promotionCount,
      promotionPlayoffSize
    )
    if (tiebreaker) newT.tiebreaker = tiebreaker
    if (winPoints !== undefined) newT.winPoints = winPoints
    if (drawPoints !== undefined) newT.drawPoints = drawPoints
    if (lossPoints !== undefined) newT.lossPoints = lossPoints
    tournaments.value.push(newT)
    active.value = newT.id
    return newT.id
  }

  return {
    create,
    createLeagueTournament,
    createSwiss,
    createCustom,
    createMultiTierLeagueTournament,
    setPromotionPlayoffSize,
    setPromotionCount,
    rebuildTiers,
    renameTournament,
    remove,
    getById,
    resetResults,
    isTournamentFinished,
  }
}
