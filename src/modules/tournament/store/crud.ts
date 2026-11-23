import type { Ref } from "vue"
import type {
  Tournament,
  LegMode,
  PhaseEdge,
  PlayoffSeedMode,
  DrawType,
  Tiebreaker,
  KnockoutStage,
  TournamentPhase,
} from "../types"
import type { Team } from "@/modules/teams/types"
import { dropSimResult } from "../utils/simulationCache"
import { applyAwayGoals, applyRedrawRounds } from "./scoring"
import { enforceDrawRules } from "./helpers"
import {
  createTournament,
  createLeague,
  createMultiTierLeague,
  createSwissTournament,
  isLeagueLike,
  isSwiss,
  isCustomFormat,
  createCustomTournament,
  clonePhaseGraph,
  entryFieldIds,
  entryPhases,
  resetPhase,
  clearPhaseResults,
  isCustomFinished,
  promotionPlayoffsDone,
  syncPromotionPlayoffs,
  randomSeed,
  uid,
  updateThirdPlaceSlotsIn,
  settleKnockout,
  recalcStandings,
  recalcLeagueStandings,
  applyThirdPlaceLegMode,
  addDays,
  linkedEntrants,
  nextSeasonField,
} from "@/engine"
import type { CreateSwissOptions } from "@/engine"

/**
 * What a new season keeps from the last one beyond its format.
 *
 * Managing a side is a commitment to a campaign, not to a fixture list, so
 * it survives into the next season — provided the team is still in the
 * competition after promotions, relegations and any hand-picked entry list.
 * Automatic transfers were chosen for the competition, so they carry on too.
 */
function carryOver(previous: Tournament, next: Tournament, linked: string[] = []) {
  const manager = previous.manager
  if (manager && next.teamIds.includes(manager.teamId)) next.manager = { ...manager }
  if (previous.autoTransfers) next.autoTransfers = true
  if (previous.awayGoals) applyAwayGoals(next, true)
  if (previous.redrawRounds) applyRedrawRounds(next, true, [])
  if (previous.drawRules)
    next.drawRules = {
      ...previous.drawRules,
      ...(previous.drawRules.limits ? { limits: { ...previous.drawRules.limits } } : {}),
    }
  // Same stadiums, a year on: 52 weeks keeps the weekday.
  if (previous.schedule)
    next.schedule = { ...previous.schedule, startDate: addDays(previous.schedule.startDate, 364) }
  // Links feed every season, and the new field remembers who came in through
  // them — only them: a regular member who also qualified through a link is
  // still a regular member, and must not be dropped when the link moves on.
  if (previous.links?.length) next.links = previous.links.map((l) => ({ ...l }))
  const previousLinked = new Set(previous.linkedTeamIds ?? [])
  const regulars = new Set(
    (isCustomFormat(previous) ? entryFieldIds(previous) : previous.teamIds).filter(
      (id) => !previousLinked.has(id)
    )
  )
  const viaLinks = linked.filter((id) => next.teamIds.includes(id) && !regulars.has(id))
  if (viaLinks.length) next.linkedTeamIds = viaLinks
}

function deriveDrawType(seeded: boolean, orderedIds?: string[]): DrawType {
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

  function newSeason(
    id: string,
    seeded = false,
    orderedIds?: string[],
    groupCount?: number,
    withThirdPlace?: boolean,
    playoffSeedMode?: PlayoffSeedMode,
    requestedTeamIds?: string[]
  ): string | undefined {
    const t = tournaments.value.find((t) => t.id === id)
    if (!t || !t.winnerId) return
    const allTeams = getTeams()
    // Linked competitions bring their qualifiers in, unless the user already
    // picked the field by hand (the new-season sheet pre-fills it with them).
    const linked = t.links?.length
      ? linkedEntrants(
          t.links,
          tournaments.value.filter((x) => x.name !== t.name)
        )
      : []
    const overrideTeamIds =
      requestedTeamIds ?? (t.links?.length ? nextSeasonField(t, tournaments.value) : undefined)
    // A custom tournament's list also holds the teams that joined a later phase
    // directly. They are not part of next season's starting field — their phase
    // asks for its entrants again when it starts — so only the field carries on.
    const effectiveTeamIds = overrideTeamIds ?? (isCustomFormat(t) ? entryFieldIds(t) : t.teamIds)
    const selected = allTeams.filter((tm) => effectiveTeamIds.includes(tm.id))
    const season =
      tournaments.value
        .filter((tr) => tr.name === t.name)
        .reduce((max, tr) => Math.max(max, tr.season), 0) + 1

    // Custom new season — the graph the user designed, replayed from scratch.
    // No promotion or relegation: a custom graph has no notion of tiers, and
    // guessing one would change a shape the user set deliberately.
    if (isCustomFormat(t)) {
      const graph = clonePhaseGraph(t)
      const newT = createCustomTournament(t.name, selected, {
        phases: graph.phases,
        phaseEdges: graph.phaseEdges,
        season,
        // The draw ceremony's order, when one ran. Without it the entry phase
        // draws itself, which for a seeded phase means a fresh shuffle within
        // the power bands rather than a repeat of last season.
        entryOrderedIds: orderedIds?.filter((id) => effectiveTeamIds.includes(id)),
      })
      if (!newT) return
      carryOver(t, newT, linked)
      if (!orderedIds) enforceDrawRules(newT, allTeams)
      tournaments.value.push(newT)
      active.value = newT.id
      return newT.id
    }

    // Swiss new season — same shape, fresh draw (new seed), results cleared.
    if (isSwiss(t) && t.swiss) {
      const teamIds = overrideTeamIds ?? t.teamIds
      const swissTeams = allTeams.filter((tm) => teamIds.includes(tm.id))
      const newT = createSwissTournament(t.name, swissTeams, season, {
        opponentCount: t.swiss.opponentCount,
        potCount: t.swiss.potCount,
        balanceHomeAway: t.swiss.balanceHomeAway,
        seed: randomSeed(),
        legMode: t.league?.legMode ?? "single",
        drawType: t.drawType === "random" ? "random" : "seeded",
        playoffEnabled: t.leaguePlayoff?.enabled ?? false,
        playoffQualifierCount: t.leaguePlayoff?.qualifierCount,
        playoffSeedMode: t.leaguePlayoff?.seedMode,
        knockoutLegMode: t.knockoutLegMode,
        finalLegMode: t.finalLegMode,
        roundLegModes: t.roundLegModes ? { ...t.roundLegModes } : undefined,
        doubleElim: t.doubleElim,
        tiebreaker: t.tiebreaker,
        winPoints: t.winPoints,
        drawPoints: t.drawPoints,
        lossPoints: t.lossPoints,
      })
      if (t.thirdPlaceLegMode) newT.thirdPlaceLegMode = t.thirdPlaceLegMode
      carryOver(t, newT, linked)
      tournaments.value.push(newT)
      active.value = newT.id
      return newT.id
    }

    // League new season
    if (t.format === "league") {
      const teamIds = overrideTeamIds ?? t.teamIds
      const leagueTeams = allTeams.filter((tm) => teamIds.includes(tm.id))
      const newT = createLeague(t.name, leagueTeams, season, t.league?.legMode ?? "single")
      if (t.tiebreaker) newT.tiebreaker = t.tiebreaker
      if (t.winPoints !== undefined) newT.winPoints = t.winPoints
      if (t.drawPoints !== undefined) newT.drawPoints = t.drawPoints
      if (t.lossPoints !== undefined) newT.lossPoints = t.lossPoints
      if (t.leaguePlayoff?.enabled) {
        newT.leaguePlayoff = {
          enabled: true,
          qualifierCount: t.leaguePlayoff.qualifierCount,
          seedMode: t.leaguePlayoff.seedMode,
          started: false,
        }
        // Carry the playoff bracket's leg-mode config over too — it lives on
        // the tournament (shared with group+bracket), not on LeaguePlayoff.
        if (t.knockoutLegMode) newT.knockoutLegMode = t.knockoutLegMode
        if (t.finalLegMode) newT.finalLegMode = t.finalLegMode
        if (t.roundLegModes) newT.roundLegModes = { ...t.roundLegModes }
        if (t.thirdPlaceLegMode) newT.thirdPlaceLegMode = t.thirdPlaceLegMode
        if (t.doubleElim) newT.doubleElim = true
      }
      carryOver(t, newT, linked)
      tournaments.value.push(newT)
      active.value = newT.id
      return newT.id
    }

    const ordered = orderedIds
      ? (orderedIds.map((oid) => allTeams.find((tm) => tm.id === oid)).filter(Boolean) as Team[])
      : undefined
    const effectiveGroupCount =
      groupCount ?? (t.format === "group+bracket" ? t.groups?.length : undefined)
    const effectiveQpg = t.format === "group+bracket" ? (t.qualifiersPerGroup ?? 2) : undefined
    const newT = createTournament(
      t.name,
      selected,
      season,
      seeded,
      ordered,
      effectiveGroupCount,
      effectiveQpg,
      t.wildcardCount ?? 0,
      t.groupLegMode ?? "single",
      t.knockoutLegMode ?? "single",
      t.finalLegMode ?? "single",
      t.roundLegModes,
      !!t.doubleElim
    )
    newT.drawType = t.drawType ?? deriveDrawType(seeded, orderedIds)
    if (playoffSeedMode) newT.playoffSeedMode = playoffSeedMode
    else if (t.playoffSeedMode) newT.playoffSeedMode = t.playoffSeedMode
    if (t.thirdPlaceLegMode) newT.thirdPlaceLegMode = t.thirdPlaceLegMode
    if (withThirdPlace && !newT.doubleElim && newT.rounds.length >= 2) {
      newT.hasThirdPlace = true
      newT.thirdPlaceMatch = { id: uid(), homeId: null, awayId: null, result: null }
      applyThirdPlaceLegMode(newT.thirdPlaceMatch, newT)
      updateThirdPlaceSlotsIn(newT)
    }
    carryOver(t, newT, linked)
    if (!orderedIds) enforceDrawRules(newT, allTeams)
    tournaments.value.push(newT)
    active.value = newT.id
    return newT.id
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

  function newMultiTierSeason(id: string, newTierTeamIds: string[][]): string | undefined {
    const t = tournaments.value.find((t) => t.id === id)
    if (!t || !t.winnerId || !t.tiers?.length) return
    const allTeams = getTeams()
    const season =
      tournaments.value
        .filter((tr) => tr.name === t.name)
        .reduce((max, tr) => Math.max(max, tr.season), 0) + 1

    const tierDefs = t.tiers.map((tier, i) => ({
      name: tier.name,
      teams: (newTierTeamIds[i] ?? [])
        .map((tid) => allTeams.find((tm) => tm.id === tid))
        .filter(Boolean) as (typeof allTeams)[0][],
    }))

    const newT = createMultiTierLeague(
      t.name,
      tierDefs,
      season,
      t.tiers[0].league.legMode,
      t.promotionCount ?? 1,
      t.promotionPlayoffSize ?? 0
    )
    if (t.tiebreaker) newT.tiebreaker = t.tiebreaker
    if (t.winPoints !== undefined) newT.winPoints = t.winPoints
    if (t.drawPoints !== undefined) newT.drawPoints = t.drawPoints
    if (t.lossPoints !== undefined) newT.lossPoints = t.lossPoints
    const prevPlayoff = t.tiers[0]?.playoff
    if (prevPlayoff?.enabled && newT.tiers?.length) {
      newT.tiers[0].playoff = {
        enabled: true,
        qualifierCount: prevPlayoff.qualifierCount,
        seedMode: prevPlayoff.seedMode,
        started: false,
      }
      // Carry the playoff bracket's leg-mode config over too — it lives on
      // the tournament (shared with group+bracket), not on LeaguePlayoff.
      if (t.knockoutLegMode) newT.knockoutLegMode = t.knockoutLegMode
      if (t.finalLegMode) newT.finalLegMode = t.finalLegMode
      if (t.roundLegModes) newT.roundLegModes = { ...t.roundLegModes }
      if (t.thirdPlaceLegMode) newT.thirdPlaceLegMode = t.thirdPlaceLegMode
      if (t.doubleElim) newT.doubleElim = true
    }
    carryOver(t, newT)
    tournaments.value.push(newT)
    active.value = newT.id
    return newT.id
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

  return {
    create,
    createLeagueTournament,
    createSwiss,
    createCustom,
    newSeason,
    newMultiTierSeason,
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
