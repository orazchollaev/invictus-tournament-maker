// modules/tournament/store/seasons.ts
//
// Starting the next season of a competition from the last one.
import type { Ref } from "vue"
import type { Tournament, PlayoffSeedMode } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import { applyAwayGoals, applyRedrawRounds } from "./scoring"
import { enforceDrawRules } from "./helpers"
import { deriveDrawType } from "./crud"
import {
  createTournament,
  createLeague,
  createMultiTierLeague,
  createSwissTournament,
  isSwiss,
  isCustomFormat,
  createCustomTournament,
  clonePhaseGraph,
  isCustomFinished,
  repairSwissPhases,
  entryFieldIds,
  randomSeed,
  uid,
  updateThirdPlaceSlotsIn,
  applyThirdPlaceLegMode,
  addDays,
  linkedEntrants,
  nextSeasonField,
} from "@/domain"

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

export function useSeasonActions(
  tournaments: Ref<Tournament[]>,
  active: Ref<string | null>,
  getTeams: () => Team[]
) {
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
      if (!isCustomFinished(t)) return
      const graph = clonePhaseGraph(t)
      repairSwissPhases(graph.phases, graph.phaseEdges, selected.length)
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

  return { newSeason, newMultiTierSeason }
}
