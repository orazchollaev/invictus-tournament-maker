import type { LegacyTiebreaker, Tiebreaker } from "@/domain/types/tournament"
import { DEFAULT_TIEBREAKER, normalizeTiebreaker } from "./tiebreak"

let _tiebreaker: Tiebreaker = [...DEFAULT_TIEBREAKER]

export function setTableConfig(config: { tiebreaker?: Tiebreaker | LegacyTiebreaker }) {
  if (config.tiebreaker !== undefined) _tiebreaker = normalizeTiebreaker(config.tiebreaker)
}

export function getTiebreaker(): Tiebreaker {
  return [..._tiebreaker]
}
