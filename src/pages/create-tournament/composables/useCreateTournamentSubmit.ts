import { useRouter } from "vue-router"
import { useTournamentStore } from "@/data/tournament/store"
import { useSettingsStore } from "@/data/settings/store"
import { useHaptic } from "@/shared/composables/useHaptic"
import { logEvent } from "@/shared/composables/useAnalytics"
import { useInterstitialAd } from "@/shared/composables/useInterstitialAd"
import { randomSeed } from "@/domain"

import type { CreateTournamentDraft } from "./useCreateTournamentDraft"

/**
 * Turns a finished create-form draft into a real tournament.
 *
 * Each format has its own store call; what follows is the same for all of them:
 * the per-team adjustments, the event log, and opening the new tournament. The
 * page keeps the flow before this -- manual draw, ceremony, or straight here.
 */
export function useCreateTournamentSubmit(draft: CreateTournamentDraft) {
  const router = useRouter()
  const store = useTournamentStore()
  const settingsStore = useSettingsStore()
  const { success: hapticSuccess } = useHaptic()
  const { onTournamentCreated } = useInterstitialAd()

  const {
    name,
    color,
    selected,
    selectedTeams,
    format,
    phaseGraph,
    drawType,
    groupCount,
    qualifiersPerGroup,
    wildcardCount,
    groupLegMode,
    hasThirdPlace,
    doubleElim,
    playoffSeedMode,
    roundLegModes,
    thirdPlaceLegMode,
    awayGoals,
    redrawRounds,
    finalLegMode,
    leagueLegMode,
    tierNames,
    teamsPerTier,
    tierCount,
    promotionCount,
    promotionPlayoffSize,
    playoffEnabled,
    playoffQualifierCount,
    leaguePlayoffSeedMode,
    swissOpponentCount,
    swissPotCount,
    swissLegMode,
    swissBalanceHomeAway,
    swissDrawType,
    tiebreaker,
    winPoints,
    drawPoints,
    lossPoints,
    teamPointAdjustments,
    teamPowerAdjustments,
    pendingSwissSeed,
    homeAdvantage,
    neutralFinal,
    autoTransfers,
    hasFinal,
    drawRules,
    hasDrawRules,
  } = draft

  /** Per-tournament settings every format shares, applied once the tournament exists. */
  function applyAdjustments(id: string, orderedIds?: string[]) {
    // A drawn order (ceremony or by hand) already is the draw; anything drawn
    // automatically is brought in line with the rules here. A field the rules
    // cannot fit is reported by the tournament page it opens on.
    if (drawRules.value && hasDrawRules.value) store.setDrawRules(id, drawRules.value, !orderedIds)
    if (homeAdvantage.value !== null || (hasFinal.value && neutralFinal.value)) {
      store.setVenue(id, homeAdvantage.value, hasFinal.value && neutralFinal.value)
    }
    if (autoTransfers.value) store.setAutoTransfers(id, true)
    if (awayGoals.value) store.setAwayGoals(id, true)
    if (redrawRounds.value) store.setRedrawRounds(id, true)
    for (const [teamId, val] of Object.entries(teamPointAdjustments.value)) {
      if (val !== 0) store.setTeamPointAdjustment(id, teamId, val)
    }
    for (const [teamId, val] of Object.entries(teamPowerAdjustments.value)) {
      if (val !== 0) store.setTeamPowerAdjustment(id, teamId, val)
    }
  }

  function applyLeaguePlayoffSettings(id: string) {
    if (!playoffEnabled.value) return
    store.changeLeaguePlayoffSettings(id, {
      enabled: true,
      qualifierCount: playoffQualifierCount.value,
      seedMode: leaguePlayoffSeedMode.value,
    })
    store.setLeaguePlayoffLegModes(
      id,
      settingsStore.knockoutLegMode,
      finalLegMode.value,
      roundLegModes.value,
      doubleElim.value
    )
  }

  const scoring = () => ({
    tiebreaker: tiebreaker.value,
    winPoints: winPoints.value,
    drawPoints: drawPoints.value,
    lossPoints: lossPoints.value,
  })

  function createCustom(teamIds: string[], orderedIds?: string[]) {
    const { phases, phaseEdges } = phaseGraph.value
    // orderedIds is present only when a draw ceremony ran: the order it produced
    // is how the entry phase is laid out, so the fixture matches what was shown.
    return store.createCustom(name.value.trim(), teamIds, { phases, phaseEdges }, orderedIds)
  }

  function createSwiss(teamIds: string[]) {
    const id = store.createSwiss(name.value.trim(), teamIds, {
      ...scoring(),
      opponentCount: swissOpponentCount.value,
      potCount: swissPotCount.value,
      balanceHomeAway: swissBalanceHomeAway.value,
      legMode: swissLegMode.value,
      drawType: swissDrawType.value,
      seed: pendingSwissSeed.value ?? randomSeed(),
      playoffEnabled: true,
      playoffQualifierCount: playoffQualifierCount.value,
      playoffSeedMode: leaguePlayoffSeedMode.value,
      knockoutLegMode: settingsStore.knockoutLegMode,
      finalLegMode: finalLegMode.value,
      roundLegModes: roundLegModes.value,
      doubleElim: doubleElim.value,
    })
    pendingSwissSeed.value = null
    return id
  }

  function createLeague(teamIds: string[]) {
    const options = { ...scoring(), legMode: leagueLegMode.value }
    if (tierCount.value <= 1) {
      return store.createLeagueTournament(name.value.trim(), teamIds, options)
    }
    const tiers = teamsPerTier.value.map((ids, i) => ({ name: tierNames.value[i], teamIds: ids }))
    return store.createMultiTierLeagueTournament(name.value.trim(), tiers, {
      ...options,
      promotionCount: promotionCount.value,
      promotionPlayoffSize: promotionPlayoffSize.value,
    })
  }

  /** A bracket, or groups with a bracket after them. */
  function createCup(teamIds: string[], orderedIds?: string[]) {
    const isGroup = format.value === "group+bracket"
    const id = store.create(name.value.trim(), teamIds, {
      seeded: drawType.value === "seeded",
      orderedIds,
      knockoutLegMode: settingsStore.knockoutLegMode,
      finalLegMode: finalLegMode.value,
      roundLegModes: roundLegModes.value,
      thirdPlaceLegMode: thirdPlaceLegMode.value,
      doubleElim: doubleElim.value,
      tiebreaker: tiebreaker.value,
      // Points and groups mean nothing to a plain bracket.
      ...(isGroup && {
        ...scoring(),
        groupCount: groupCount.value,
        qualifiersPerGroup: qualifiersPerGroup.value,
        wildcardCount: wildcardCount.value,
        groupLegMode: groupLegMode.value,
      }),
    })
    store.setDrawType(id, drawType.value)
    if (isGroup) store.setPlayoffSeedMode(id, playoffSeedMode.value)
    if (hasThirdPlace.value && !doubleElim.value) store.toggleThirdPlace(id)
    return id
  }

  function createByFormat(orderedIds?: string[]) {
    if (format.value === "custom") return createCustom(selected.value, orderedIds)
    if (format.value === "swiss") return createSwiss(selected.value)
    if (format.value === "league") return createLeague(selected.value)
    return createCup(selected.value, orderedIds)
  }

  function doCreate(orderedIds?: string[]) {
    hapticSuccess()
    const id = createByFormat(orderedIds)
    // Only a custom graph can be refused: the store validates it again. The
    // button is disabled on the same check, so this is the backstop.
    if (!id) return
    store.setTournamentColor(id, color.value)
    // A Swiss or league table is not laid out by a drawn order.
    const drawn = format.value === "swiss" || format.value === "league" ? undefined : orderedIds
    applyAdjustments(id, drawn)
    if (format.value === "league") applyLeaguePlayoffSettings(id)
    void logEvent("create_tournament", {
      format: format.value,
      team_count: selectedTeams.value.length,
    })
    void onTournamentCreated()
    router.push(`/tournaments/${id}`)
  }

  return { doCreate }
}
