import { computed } from "vue"
import { useEngineLabels } from "@/shared/composables/useEngineLabels"
import { getLeaguePlayoffData } from "@/domain"
import type { FlatMatch } from "../utils/types"
import type { GroupMatch, LeagueMatchday, Tournament } from "@/domain/types/tournament"
import { useFixtureStages, type FixtureStage } from "./useFixtureStages"

export interface FixtureRow {
  match: GroupMatch
  /** The match's index in its group or matchday, which every write is addressed by. */
  mi: number
}

export interface GroupWeekSection {
  groupIdx: number
  groupName: string
  rows: FixtureRow[]
}

export type LeagueStage = Extract<FixtureStage, { kind: "league" }>

/** The matchday a league stage stands for, in the single table or in its division. */
export function stageMatchday(t: Tournament, stage: LeagueStage): LeagueMatchday | undefined {
  const league = stage.tierIdx === null ? t.league : t.tiers?.[stage.tierIdx]?.league
  return league?.matchdays[stage.matchdayIdx]
}

/** The stage picked in the fixtures panel, and its matches as flat lists. */
export function useFixtureRows(tournament: () => Tournament) {
  const { engineLabel } = useEngineLabels()
  const stages = useFixtureStages(tournament)
  const { selectedStage } = stages

  const groupWeekSections = computed<GroupWeekSection[]>(() => {
    const stage = selectedStage.value
    if (stage?.kind !== "group-week") return []
    return (tournament().groups ?? [])
      .map((group, gi) => {
        const perRound = Math.floor(group.teamIds.length / 2) || group.matches.length
        const start = stage.roundIdx * perRound
        const rows = group.matches
          .slice(start, start + perRound)
          .map((match, j) => ({ match, mi: start + j }))
        return { groupIdx: gi, groupName: engineLabel(group.name), rows }
      })
      .filter((section) => section.rows.length > 0)
  })

  const leagueRows = computed<FixtureRow[]>(() => {
    const stage = selectedStage.value
    if (stage?.kind !== "league") return []
    return (stageMatchday(tournament(), stage)?.matches ?? []).map((match, mi) => ({ match, mi }))
  })

  // True once the selected knockout/third-place stage has real matches to show
  // (group-week/league stages always do — only the bracket can be a
  // not-yet-seeded placeholder).
  const stageReady = computed(() => {
    const stage = selectedStage.value
    if (stage?.kind === "knockout" || stage?.kind === "third-place") return stage.ready
    return true
  })

  const knockoutMatches = computed<FlatMatch[]>(() => {
    const stage = selectedStage.value
    if (!stage || !stageReady.value) return []
    if (stage.kind === "third-place") {
      const tp = tournament().thirdPlaceMatch
      return tp ? [{ ...tp, _origRound: -1, _origMatch: -1, _isThirdPlace: true }] : []
    }
    if (stage.kind !== "knockout") return []
    return (tournament().rounds[stage.roundIdx]?.matches ?? []).map((m, mi) => ({
      ...m,
      _origRound: stage.roundIdx,
      _origMatch: mi,
    }))
  })

  /** The stage's results are settled: the next stage was already drawn from them. */
  const stageLocked = computed(() => {
    const stage = selectedStage.value
    if (stage?.kind === "group-week") return !!tournament().groupsDone
    // Only a custom phase's view says this of a table or a bare bracket.
    if (tournament().format !== "group+bracket" && tournament().groupsDone) return true
    if (stage?.kind === "league" && !stage.tierIdx)
      return !!getLeaguePlayoffData(tournament())?.started
    return false
  })

  /** How many of the stage's fixtures have been played. */
  const stageProgress = computed(() => {
    const matches: { result: unknown }[] = [
      ...groupWeekSections.value.flatMap((s) => s.rows.map((r) => r.match)),
      ...leagueRows.value.map((r) => r.match),
      ...knockoutMatches.value,
    ]
    return { played: matches.filter((m) => !!m.result).length, total: matches.length }
  })

  const stageDone = computed(
    () => !!selectedStage.value && stageProgress.value.played === stageProgress.value.total
  )

  return {
    ...stages,
    groupWeekSections,
    leagueRows,
    knockoutMatches,
    stageReady,
    stageLocked,
    stageProgress,
    stageDone,
  }
}
