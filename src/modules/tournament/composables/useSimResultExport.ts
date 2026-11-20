import type { Team } from "@/modules/teams/types"
import { saveFile } from "@/lib/fileShare"
import type { Tournament } from "../types"
import { averagePosition, reachOrder, reachStageShort } from "../utils/simStages"

/** Per-team totals accumulated across every simulated run. */
export interface SimTeamStat {
  teamId: string
  wins: number
  runnerUp: number
  top4: number
  groupAdvanced: number
  totalPoints: number
  totalGF: number
  totalGA: number
  topThree: number
  /** Runs reaching each knockout round, by distance from the final (0 = final). */
  reach?: number[]
  /** Runs finishing in each place of the team's own table, 0 = first. */
  positions?: number[]
}

export interface SimResultShape {
  format: string
  runs: number
  hasGroups?: boolean
  bracketRounds?: number
  fromCurrent?: boolean
  finals?: { teamIds: [string, string]; count: number }[]
  teamStats: SimTeamStat[]
}

export interface SimExportContext {
  tournament: Tournament
  result: SimResultShape
  /** Already sorted for display; the export keeps that order. */
  stats: SimTeamStat[]
  teamById: (id: string) => Team | undefined
  isBracket: boolean
  showTop4: boolean
  hasGroups: boolean
}

/** Percentages and averages are reported to two decimals in exports. */
const PRECISION = 2

function ratio(value: number, runs: number): number {
  if (!runs) return 0
  return parseFloat(((value / runs) * 100).toFixed(PRECISION))
}

function mean(total: number, runs: number): number {
  if (!runs) return 0
  return parseFloat((total / runs).toFixed(PRECISION))
}

/**
 * Through saveFile, not a download link: a link does nothing in the Android
 * WebView, so on the phone the export used to silently go nowhere.
 */
function download(content: string, mime: string, filename: string) {
  void saveFile({ blob: new Blob([content], { type: mime }), filename })
}

/** The tournament name is user text; strip what a file path cannot hold. */
function baseFilename(ctx: SimExportContext) {
  const name = ctx.tournament.name.replace(/[\\/:*?"<>|]+/g, "_").trim() || "tournament"
  return `${name}_sim_${ctx.result.runs}`
}

export function buildJsonPayload(ctx: SimExportContext) {
  const { result, stats, teamById, isBracket, showTop4, hasGroups } = ctx
  const runs = result.runs

  return {
    tournament: ctx.tournament.name,
    season: ctx.tournament.season,
    format: result.format,
    runs,
    fromCurrent: !!result.fromCurrent,
    generatedAt: new Date().toISOString(),
    finals: (result.finals ?? []).map((f) => ({
      teams: f.teamIds.map((id) => teamById(id)?.name ?? id),
      count: f.count,
      pct: ratio(f.count, runs),
    })),
    teams: stats.map((s) => {
      const team = teamById(s.teamId)
      const base = {
        name: team?.name ?? s.teamId,
        power: team?.power ?? 0,
        wins: s.wins,
        winPct: ratio(s.wins, runs),
        ...(s.reach?.length
          ? {
              reachPct: Object.fromEntries(
                reachOrder(s.reach.length).map((d) => [
                  reachStageShort(d),
                  ratio(s.reach![d], runs),
                ])
              ),
            }
          : {}),
        ...(s.positions?.length
          ? {
              avgPosition: mean(averagePosition(s.positions) * runs, runs),
              positionPct: s.positions.map((n) => ratio(n, runs)),
            }
          : {}),
      }

      if (!isBracket) {
        return {
          ...base,
          avgPoints: mean(s.totalPoints, runs),
          avgGoalsFor: mean(s.totalGF, runs),
          avgGoalsAgainst: mean(s.totalGA, runs),
          topThreePct: ratio(s.topThree, runs),
        }
      }

      return {
        ...base,
        runnerUp: s.runnerUp,
        runnerUpPct: ratio(s.runnerUp, runs),
        ...(showTop4 ? { top4: s.top4, top4Pct: ratio(s.top4, runs) } : {}),
        ...(hasGroups
          ? { groupAdvanced: s.groupAdvanced, groupAdvancedPct: ratio(s.groupAdvanced, runs) }
          : {}),
      }
    }),
  }
}

export function buildCsv(ctx: SimExportContext): string {
  const { result, stats, teamById, isBracket, showTop4, hasGroups } = ctx
  const runs = result.runs

  const headers = ["Team", "Power", "Win%", "Wins"]
  if (isBracket) {
    headers.push("Runner-up%", "Runner-ups")
    if (showTop4) headers.push("Top 4%", "Top 4")
    if (hasGroups) headers.push("Group Adv.%", "Group Adv.")
  } else {
    headers.push("Title%", "Avg Pts", "Avg GF", "Avg GA", "Top 3%")
  }
  const reachCols = reachOrder(stats[0]?.reach?.length ?? 0)
  const placeCount = stats[0]?.positions?.length ?? 0
  for (const d of reachCols) headers.push(`Reach ${reachStageShort(d)}%`)
  if (placeCount) {
    headers.push("Avg Pos")
    for (let p = 1; p <= placeCount; p++) headers.push(`Pos ${p}%`)
  }

  const rows = stats.map((s) => {
    const team = teamById(s.teamId)
    const row: (string | number)[] = [
      team?.name ?? s.teamId,
      team?.power ?? 0,
      ratio(s.wins, runs),
      s.wins,
    ]

    if (isBracket) {
      row.push(ratio(s.runnerUp, runs), s.runnerUp)
      if (showTop4) row.push(ratio(s.top4, runs), s.top4)
      if (hasGroups) row.push(ratio(s.groupAdvanced, runs), s.groupAdvanced)
    } else {
      row.push(
        ratio(s.wins, runs),
        mean(s.totalPoints, runs),
        mean(s.totalGF, runs),
        mean(s.totalGA, runs),
        ratio(s.topThree, runs)
      )
    }
    for (const d of reachCols) row.push(ratio(s.reach?.[d] ?? 0, runs))
    if (placeCount) {
      row.push(mean(averagePosition(s.positions ?? []) * runs, runs))
      for (let p = 0; p < placeCount; p++) row.push(ratio(s.positions?.[p] ?? 0, runs))
    }
    return row
  })

  return [headers, ...rows].map((r) => r.join(",")).join("\n")
}

/** Saves the simulation table as JSON or CSV (the share sheet on Android). */
export function useSimResultExport(getContext: () => SimExportContext | null) {
  function saveJSON() {
    const ctx = getContext()
    if (!ctx) return
    const json = JSON.stringify(buildJsonPayload(ctx), null, 2)
    download(json, "application/json", `${baseFilename(ctx)}.json`)
  }

  function saveCSV() {
    const ctx = getContext()
    if (!ctx) return
    download(buildCsv(ctx), "text/csv", `${baseFilename(ctx)}.csv`)
  }

  return { saveJSON, saveCSV }
}
