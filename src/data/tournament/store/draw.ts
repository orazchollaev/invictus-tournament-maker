import type { Ref } from "vue"
import type {
  Tournament,
  PlayoffSeedMode,
  LegMode,
  KnockoutStage,
  SwissConfig,
} from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import {
  createTournament,
  createLeague,
  buildLeagueMatchdays,
  buildSwissLeague,
  clampSwissOpponentCount,
  isLeagueLike,
  isSwiss,
  isCustomFormat,
  legModeToCount,
  randomSeed,
  buildEmptyBracketRounds,
  finalizeBracket,
  hasPlayedMatch,
  type DrawRules,
  type DrawRulesOutcome,
} from "@/domain"
import { enforceDrawRules } from "./helpers"

export function useDrawActions(tournaments: Ref<Tournament[]>, getTeams: () => Team[]) {
  /**
   * Whether a ball has been kicked yet — the gate on redrawing a fixture and on
   * taking charge of a team.
   *
   * Asked through the match iterator rather than by walking the containers by
   * hand: the hand-written version knew about four of them, so a custom
   * tournament (whose fixtures live inside its phases) always answered "no
   * results" and let a draw be rebuilt over played matches.
   */
  function hasAnyResults(tournamentId: string): boolean {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    return !!t && hasPlayedMatch(t)
  }

  /**
   * Each division's line-up after the field changed: teams that stay keep
   * their division, a removed team leaves it, and a newcomer joins the
   * smallest division (the lowest one on a tie). If that leaves a division
   * too small to play, the field is re-split by power, strongest on top.
   */
  function tierBuckets(t: Tournament, selected: Team[]): string[][] {
    const tiers = t.tiers ?? []
    const keep = new Set(selected.map((tm) => tm.id))
    const buckets = tiers.map((tier) => tier.teamIds.filter((id) => keep.has(id)))
    const placed = new Set(buckets.flat())
    for (const tm of selected) {
      if (placed.has(tm.id)) continue
      let target = buckets.length - 1
      buckets.forEach((b, i) => {
        if (b.length < buckets[target].length) target = i
      })
      buckets[target].push(tm.id)
    }
    if (buckets.every((b) => b.length >= 2)) return buckets

    const sorted = [...selected].sort((a, b) => b.power - a.power).map((tm) => tm.id)
    const base = Math.floor(sorted.length / tiers.length)
    const extra = sorted.length % tiers.length
    let offset = 0
    return tiers.map((_, i) => {
      const size = base + (i < extra ? 1 : 0)
      const ids = sorted.slice(offset, offset + size)
      offset += size
      return ids
    })
  }

  function rebuildDraw(
    t: Tournament,
    seeded = false,
    orderedIds?: string[],
    groupCount?: number,
    qualifiersPerGroup?: number
  ) {
    const allTeams = getTeams()
    const selected = allTeams.filter((tm) => t.teamIds.includes(tm.id))

    // Swiss redraws its opponent graph from a fresh seed; the config (opponent
    // count, pots, leg mode) is what stays fixed, not the fixture.
    if (isSwiss(t) && t.swiss) {
      // Adding or removing a team can invalidate the configured opponent count;
      // keep the stored config in step with the fixture that actually gets built.
      t.swiss = {
        ...t.swiss,
        opponentCount: clampSwissOpponentCount(selected.length, t.swiss.opponentCount),
        seed: randomSeed(),
      }
      t.league = buildSwissLeague(selected, {
        ...t.swiss,
        legMode: t.league?.legMode ?? "single",
        drawType: t.drawType === "random" ? "random" : "seeded",
      })
      if (t.leaguePlayoff) t.leaguePlayoff.started = false
      t.rounds = []
      t.winnerId = null
      return
    }

    if (t.format === "league" && t.tiers?.length) {
      const buckets = tierBuckets(t, selected)
      t.tiers.forEach((tier, i) => {
        tier.teamIds = buckets[i]
        tier.league.matchdays = buildLeagueMatchdays(
          tier.teamIds,
          legModeToCount(tier.league.legMode)
        )
        tier.league.standings = tier.teamIds.map((teamId) => ({
          teamId,
          played: 0,
          won: 0,
          drawn: 0,
          lost: 0,
          gf: 0,
          ga: 0,
          gd: 0,
          pts: 0,
        }))
      })
      t.teamIds = buckets.flat()
      // Promotion play-offs are drawn from finished tables, which no longer exist.
      t.phases = undefined
      if (t.tiers[0].playoff) t.tiers[0].playoff.started = false
      t.winnerId = null
      return
    }

    if (t.format === "league" && t.league) {
      const fresh = createLeague(t.name, selected, t.season, t.league.legMode)
      t.league = fresh.league
      t.winnerId = null
      return
    }

    const resolvedGroupCount =
      t.format === "group+bracket"
        ? Math.min(groupCount ?? t.groups?.length ?? 2, Math.floor(selected.length / 2))
        : undefined
    const resolvedQpg =
      t.format === "group+bracket" ? (qualifiersPerGroup ?? t.qualifiersPerGroup ?? 2) : undefined
    const ordered = orderedIds
      ? (orderedIds.map((id) => allTeams.find((tm) => tm.id === id)).filter(Boolean) as Team[])
      : undefined
    const fresh = createTournament(
      t.name,
      selected,
      t.season,
      seeded,
      ordered,
      resolvedGroupCount,
      resolvedQpg,
      t.wildcardCount ?? 0,
      t.groupLegMode ?? "single",
      t.knockoutLegMode ?? "single",
      t.finalLegMode ?? "single",
      t.roundLegModes,
      !!t.doubleElim
    )
    t.rounds = fresh.rounds
    t.winnerId = null
    if (fresh.groups) {
      t.groups = fresh.groups
      t.groupsDone = false
      t.qualifiersPerGroup = fresh.qualifiersPerGroup
      t.wildcardCount = fresh.wildcardCount
    }
    // A hand-placed or ceremony order already is the draw; anything drawn here follows the rules.
    if (!orderedIds) enforceDrawRules(t, allTeams)
  }

  // Re-derives the empty knockout-bracket placeholder (round count/size only — no
  // teams assigned yet) from the current qualifier/wildcard settings, without touching
  // the groups themselves. Used when qualification settings change mid-group-stage so
  // the Bracket tab preview stays the right size, while existing group fixtures/results
  // are left untouched (the real bracket only gets seeded once seedBracketFromGroups runs).
  function regenerateEmptyBracket(t: Tournament) {
    if (!t.groups) return
    const groupCount = t.groups.length
    const minGroupSize = Math.floor(t.teamIds.length / groupCount)
    const clampedQpg = Math.max(1, Math.min(t.qualifiersPerGroup ?? 2, minGroupSize))
    const clampedWildcards = Math.max(0, Math.min(t.wildcardCount ?? 0, groupCount))
    t.qualifiersPerGroup = clampedQpg
    t.wildcardCount = clampedWildcards > 0 ? clampedWildcards : undefined

    const qualifierCount = groupCount * clampedQpg + clampedWildcards
    const bracketSize = Math.pow(2, Math.ceil(Math.log2(Math.max(qualifierCount, 2))))
    t.rounds = finalizeBracket(buildEmptyBracketRounds(bracketSize), t, [])
  }

  function changeWildcardCount(tournamentId: string, count: number) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t || t.format !== "group+bracket" || t.groupsDone) return
    const max = t.groups?.length ?? 0
    t.wildcardCount = Math.max(0, Math.min(count, max)) || undefined
    regenerateEmptyBracket(t)
  }

  function setLegMode(tournamentId: string, stage: "group" | "knockout" | "final", mode: LegMode) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t || hasAnyResults(tournamentId)) return
    if (stage === "group") t.groupLegMode = mode
    else if (stage === "knockout") t.knockoutLegMode = mode
    else t.finalLegMode = mode
    rebuildDraw(t)
  }

  function setRoundLegMode(tournamentId: string, stage: KnockoutStage, mode: LegMode) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t || hasAnyResults(tournamentId)) return
    t.roundLegModes = { ...t.roundLegModes, [stage]: mode }
    rebuildDraw(t)
  }

  function changeGroupCount(tournamentId: string, count: number) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t || t.format !== "group+bracket" || hasAnyResults(tournamentId)) return
    const max = Math.floor(t.teamIds.length / 2)
    const clamped = Math.max(2, Math.min(count, max))
    const minGroupSize = Math.floor(t.teamIds.length / clamped)
    const clampedQpg = Math.max(1, Math.min(t.qualifiersPerGroup ?? 2, minGroupSize))
    rebuildDraw(t, false, undefined, clamped, clampedQpg)
  }

  function changeQualifiersPerGroup(tournamentId: string, qpg: number) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t || t.format !== "group+bracket" || t.groupsDone) return
    t.qualifiersPerGroup = qpg
    regenerateEmptyBracket(t)
  }

  function addTeamToTournament(tournamentId: string, teamId: string) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    // A custom field is sized by its phase graph; it is not edited team by team.
    if (!t || isCustomFormat(t) || hasAnyResults(tournamentId)) return
    if (t.teamIds.includes(teamId)) return
    t.teamIds = [...t.teamIds, teamId]
    rebuildDraw(t)
  }

  function removeTeamFromTournament(tournamentId: string, teamId: string) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t || isCustomFormat(t) || hasAnyResults(tournamentId)) return
    // Every division needs at least two teams to play a fixture.
    if (t.teamIds.length <= Math.max(2, 2 * (t.tiers?.length ?? 0))) return
    t.teamIds = t.teamIds.filter((id) => id !== teamId)
    rebuildDraw(t)
  }

  function redrawTournament(tournamentId: string, seeded = false, orderedIds?: string[]) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t || hasAnyResults(tournamentId)) return
    t.drawType = orderedIds ? "manual" : seeded ? "seeded" : "random"
    rebuildDraw(t, seeded, orderedIds)
  }

  /**
   * Sets (or clears) the draw rules. With `enforce`, an unplayed automatic
   * draw is brought in line straight away; the outcome says whether it could be.
   */
  function setDrawRules(
    tournamentId: string,
    rules: DrawRules | null,
    enforce = true
  ): DrawRulesOutcome {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t) return "ok"
    if (!rules) {
      delete t.drawRules
      return "ok"
    }
    t.drawRules = { ...rules, ...(rules.limits ? { limits: { ...rules.limits } } : {}) }
    return enforce ? enforceDrawRules(t, getTeams()) : "ok"
  }

  function setDrawType(tournamentId: string, type: "random" | "seeded" | "manual") {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t) return
    t.drawType = type
  }

  function setPlayoffSeedMode(tournamentId: string, mode: PlayoffSeedMode) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t) return
    t.playoffSeedMode = mode
  }

  /**
   * Swiss shape changes (opponent count, pots, home/away balance). Only
   * possible before any result exists, since every one of them redraws the
   * fixture from scratch.
   */
  function changeSwissConfig(tournamentId: string, patch: Partial<SwissConfig>) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t || !isSwiss(t) || !t.swiss || hasAnyResults(tournamentId)) return
    t.swiss = { ...t.swiss, ...patch }
    rebuildDraw(t)
  }

  function setLeagueLegMode(tournamentId: string, mode: LegMode) {
    const t = tournaments.value.find((t) => t.id === tournamentId)
    if (!t || !isLeagueLike(t) || hasAnyResults(tournamentId)) return
    if (t.tiers?.length) {
      for (const tier of t.tiers) {
        tier.league.legMode = mode
      }
      rebuildDraw(t)
      return
    }
    if (!t.league) return
    t.league.legMode = mode
    rebuildDraw(t)
  }

  return {
    hasAnyResults,
    setLegMode,
    setRoundLegMode,
    setLeagueLegMode,
    changeSwissConfig,
    changeGroupCount,
    changeQualifiersPerGroup,
    changeWildcardCount,
    addTeamToTournament,
    removeTeamFromTournament,
    redrawTournament,
    setDrawRules,
    setDrawType,
    setPlayoffSeedMode,
  }
}
