import type { ComputedRef } from "vue"
import { getLeaguePlayoffData, KNOCKOUT_STAGES } from "@/domain"
import { drawRulesNotice } from "@/data/tournament/store/helpers"
import { useTournamentStore } from "@/data/tournament/store"
import { showAlert } from "@/shared/composables/useDialog"
import type { RefsOf } from "@/shared/composables/refsOf"
import { i18n } from "@/shared/i18n"
import type { Tournament } from "@/domain/types/tournament"
import type { SettingsKey, SettingsValues } from "../utils/settingsValues"

interface SettingsToSave {
  tournamentId: ComputedRef<string>
  original: ComputedRef<Tournament | undefined>
  fields: RefsOf<SettingsValues>
  saved: ComputedRef<SettingsValues>
  valueOf: <K extends SettingsKey>(key: K) => SettingsValues[K]
  changed: (...keys: SettingsKey[]) => boolean
  isLeagueFormat: ComputedRef<boolean>
  isSwissFormat: ComputedRef<boolean>
  usesStandings: ComputedRef<boolean>
}

/**
 * Turns the changed fields into store actions. The order matters: the teams go
 * in before the shape they fill, and scoring comes after anything that rebuilds
 * a table.
 */
export function useSettingsSave(draft: SettingsToSave) {
  const store = useTournamentStore()
  const { fields, saved, valueOf, changed } = draft

  function saveTeams(id: string) {
    const before = new Set(saved.value.teamIds)
    const after = new Set(fields.teamIds.value)
    for (const teamId of after) if (!before.has(teamId)) store.addTeamToTournament(id, teamId)
    for (const teamId of before) if (!after.has(teamId)) store.removeTeamFromTournament(id, teamId)
  }

  function saveDraw(id: string) {
    if (changed("drawType")) store.setDrawType(id, fields.drawType.value)
    if (changed("playoffSeedMode")) store.setPlayoffSeedMode(id, fields.playoffSeedMode.value)
    if (changed("groupCount")) store.changeGroupCount(id, fields.groupCount.value)
    if (changed("qualifiersPerGroup")) {
      store.changeQualifiersPerGroup(id, fields.qualifiersPerGroup.value)
    }
    if (changed("wildcardCount")) store.changeWildcardCount(id, fields.wildcardCount.value)
    if (changed("hasThirdPlace")) store.toggleThirdPlace(id)
  }

  function saveLegs(id: string) {
    const { finalLegMode, roundLegModes, thirdPlaceLegMode } = fields
    if (changed("groupLegMode")) store.setLegMode(id, "group", fields.groupLegMode.value)
    if (draft.isLeagueFormat.value) {
      // League+playoff: knockout/final legs live on the tournament but must not
      // go through setLegMode's rebuildDraw, which would wipe league standings.
      if (changed("finalLegMode", "roundLegModes")) {
        const knockout = draft.original.value?.knockoutLegMode ?? "single"
        store.setLeaguePlayoffLegModes(id, knockout, finalLegMode.value, roundLegModes.value)
      }
    } else {
      if (changed("finalLegMode")) store.setLegMode(id, "final", finalLegMode.value)
      for (const stage of KNOCKOUT_STAGES) {
        const mode = roundLegModes.value[stage]
        if (mode !== saved.value.roundLegModes[stage]) store.setRoundLegMode(id, stage, mode)
      }
      if (changed("thirdPlaceLegMode")) store.setThirdPlaceLegMode(id, thirdPlaceLegMode.value)
    }
    if (changed("leagueLegMode")) store.setLeagueLegMode(id, fields.leagueLegMode.value)
  }

  /**
   * The draw type decides whether Swiss uses pots at all, so a change to it has
   * to redraw the fixture — setDrawType alone only records the field.
   */
  function saveSwiss(id: string, drawTypeChanged: boolean) {
    if (!draft.isSwissFormat.value) return
    const shapeChanged = changed("swissOpponentCount", "swissPotCount", "swissBalanceHomeAway")
    if (!shapeChanged && !drawTypeChanged) return
    store.changeSwissConfig(id, {
      opponentCount: fields.swissOpponentCount.value,
      potCount: fields.swissPotCount.value,
      balanceHomeAway: fields.swissBalanceHomeAway.value,
    })
  }

  function saveDivisions(id: string) {
    if (changed("tierCount")) store.rebuildTiers(id, fields.tierCount.value)
    if (changed("promotionCount")) store.setPromotionCount(id, fields.promotionCount.value)
    if (changed("promotionPlayoffSize")) {
      store.setPromotionPlayoffSize(id, fields.promotionPlayoffSize.value)
    }
  }

  /** Playoff config is frozen once the bracket has been seeded; the store refuses it too. */
  function savePlayoff(id: string) {
    const started = !!draft.original.value && !!getLeaguePlayoffData(draft.original.value)?.started
    if (started) return
    if (!changed("playoffEnabled", "playoffQualifierCount", "leaguePlayoffSeedMode")) return
    store.changeLeaguePlayoffSettings(id, {
      enabled: fields.playoffEnabled.value,
      qualifierCount: fields.playoffQualifierCount.value,
      seedMode: fields.leaguePlayoffSeedMode.value,
    })
  }

  function saveRules(id: string) {
    if (changed("tiebreaker")) store.setTiebreaker(id, fields.tiebreaker.value)
    if (changed("awayGoals")) store.setAwayGoals(id, fields.awayGoals.value)
    if (changed("redrawRounds")) store.setRedrawRounds(id, fields.redrawRounds.value)
    if (changed("drawRules")) {
      // Saving rules redraws an unplayed automatic draw to fit; a hand-placed one stays.
      const redraw = draft.original.value?.drawType !== "manual"
      const outcome = store.setDrawRules(id, fields.drawRules.value, redraw)
      if (outcome === "impossible") {
        drawRulesNotice.value = null
        void showAlert(i18n.global.t("drawRules.impossible"))
      }
    }
    if (changed("homeAdvantage", "neutralFinal")) {
      store.setVenue(id, fields.homeAdvantage.value, valueOf("neutralFinal"))
    }
    if (changed("winPoints", "drawPoints", "lossPoints")) {
      const { winPoints, drawPoints, lossPoints } = fields
      store.setPointsConfig(id, winPoints.value, drawPoints.value, lossPoints.value)
    }
  }

  /** Writes the per-team values that moved, zeroing entries that were removed. */
  function saveAdjustments(
    key: "teamPointAdjustments" | "teamPowerAdjustments",
    set: (teamId: string, value: number) => void
  ) {
    const before = saved.value[key]
    const after = fields[key].value
    for (const [teamId, value] of Object.entries(after)) {
      if (value !== (before[teamId] ?? 0)) set(teamId, value)
    }
    for (const teamId of Object.keys(before)) if (!(teamId in after)) set(teamId, 0)
  }

  return function save() {
    if (!draft.original.value) return
    const id = draft.tournamentId.value
    if (changed("name")) store.renameTournament(id, valueOf("name"))
    // After the name: a colour that came from the old name is kept, not re-derived.
    if (changed("color")) store.setTournamentColor(id, fields.color.value)
    // Asked before saveDraw writes it: `changed` follows the tournament.
    const drawTypeChanged = changed("drawType")
    saveTeams(id)
    saveDraw(id)
    saveLegs(id)
    saveSwiss(id, drawTypeChanged)
    saveDivisions(id)
    savePlayoff(id)
    saveRules(id)
    if (draft.usesStandings.value) {
      saveAdjustments("teamPointAdjustments", (teamId, value) =>
        store.setTeamPointAdjustment(id, teamId, value)
      )
    }
    saveAdjustments("teamPowerAdjustments", (teamId, value) =>
      store.setTeamPowerAdjustment(id, teamId, value)
    )
    // Pressing Save here is enough: the tournament page does not ask for it again.
    void store.saveNow(id).then((ok) => {
      if (!ok) void showAlert(i18n.global.t("tournament.saveFailed"))
    })
  }
}
