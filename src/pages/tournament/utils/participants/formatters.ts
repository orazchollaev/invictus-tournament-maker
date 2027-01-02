import { createEngineLabel } from "@/shared/composables/useEngineLabels"
import type { ParticipantRow, TeamStats } from "./types"

/** Translate function shape, matching vue-i18n's `t`. */
type Translate = (key: string, params?: Record<string, unknown>) => string

/** English keeps real ordinal suffixes; other locales use a plain marker the message wraps. */
function ordinalSuffix(n: number, locale: string): string {
  if (locale === "es" || locale === "pt") return `${n}º`
  if (locale === "ru") return `${n}-й`
  if (locale === "tr") return `${n}.`
  if (locale !== "en") return `${n}`

  const mod10 = n % 10
  const mod100 = n % 100
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`
  if (mod10 === 1) return `${n}st`
  if (mod10 === 2) return `${n}nd`
  if (mod10 === 3) return `${n}rd`
  return `${n}th`
}

function placeLabel(pos: number, t: Translate, locale: string): string {
  return t("participants.place", { ordinal: ordinalSuffix(pos, locale) })
}

function eliminationLabel(row: ParticipantRow, t: Translate): string {
  if (!row.eliminatedRound) return ""
  // Every group's losers went out at the same stage, whatever their group is called.
  const round =
    row.eliminatedRound === row.groupName
      ? t("tournament.tabs.groups")
      : createEngineLabel(t)(row.eliminatedRound)
  return t("participants.eliminated", { round })
}

export function goalDiff(s: TeamStats): string {
  const d = s.gf - s.ga
  return d > 0 ? `+${d}` : `${d}`
}

/** What a team's finish is called; empty when it has none. A table's places share a name. */
function finishLabel(row: ParticipantRow, t: Translate, locale: string): string {
  if (row.leaguePosition !== null) return row.tierLabel ?? t("tournament.tabs.league")
  if (row.isWinner) return t("tournament.champion")
  if (row.isSecondPlace) return placeLabel(2, t, locale)
  if (row.isThirdPlace) return placeLabel(3, t, locale)
  if (row.isFourthPlace) return placeLabel(4, t, locale)
  return eliminationLabel(row, t)
}

/** Rows already in result order, cut into blocks that finished alike. */
export function groupByFinish(rows: ParticipantRow[], t: Translate, locale: string) {
  const blocks = new Map<string, ParticipantRow[]>()
  for (const row of rows) {
    const label = finishLabel(row, t, locale)
    const block = blocks.get(label)
    if (block) block.push(row)
    else blocks.set(label, [row])
  }
  // With a champion crowned nobody is still playing, and before the first exit everybody is.
  const racing = blocks.size > 1 && !rows.some((r) => r.isWinner)
  return [...blocks].map(([label, rows]) => ({
    label: label || (racing ? t("participants.stillIn") : ""),
    rows,
  }))
}

/**
 * Ranking value for the default "Result" sort. Bands are spaced far apart so a
 * podium always outranks a playoff exit, which always outranks a league placing.
 */
export function resultScore(r: ParticipantRow): number {
  if (r.isWinner) return 0
  if (r.isSecondPlace) return 1
  if (r.isThirdPlace) return 2
  if (r.isFourthPlace) return 3
  // Bracket / playoff round losers — later rounds rank better.
  if (r.eliminatedRoundIdx >= 1000) return 10 + (9999 - r.eliminatedRoundIdx)
  // League table position (pure league, or non-qualifiers below the playoff cutoff).
  if (r.leaguePosition !== null) return 20000 + r.leaguePosition
  // Still playing: behind whoever has a medal, ahead of everyone who is out.
  if (!r.eliminatedRound && r.eliminatedRoundIdx === -1) return 5
  return 30000 - r.eliminatedRoundIdx
}
