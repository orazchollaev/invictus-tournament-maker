// engine/events/index.ts
export { buildLineup, FORMATION, LINEUP_SIZE, UNKNOWN_POWER } from "./lineup"
export type { Lineup, LineupSlot } from "./lineup"
export { generateMatchStats, assembleMatchStats } from "./generate"
export type { GenerateMatchStatsInput, AssembleMatchStatsInput } from "./generate"
export type { SideState } from "./sideState"
export { generateTeamStats } from "./teamStats"
export { computeRating, rollPerformance, MIN_RATING, MAX_RATING } from "./rating"
export type { MatchOutcome, RatingInput } from "./rating"
export {
  ensureMatchStats,
  markLegacyMatchStats,
  claimWatchedStats,
  pendingStatsJobs,
  computeStatsForJob,
  computeStatsForJobs,
  applyStatsResults,
} from "./ensure"
export type { PendingStatsJob, StatsJobResult } from "./ensure"
export {
  pendingKey,
  stashWatchedMatch,
  claimWatchedMatch,
  dropWatchedMatch,
  clearPendingStats,
} from "./pending"
export type { WatchedMatch } from "./pending"
export { packStats, unpackStats, statsOf, packedStatsFor, clearStatsCache } from "./packStats"
export type { PackedStats } from "./packStats"
export {
  blankStats,
  draftFromStats,
  isGoalEvent,
  maxMinute,
  rebuildStats,
  redsOfDraft,
  scoreOfEvents,
  shootoutTally,
  MAX_EXTRA_TIME_MINUTE,
  MAX_REGULATION_MINUTE,
} from "./editor"
export type { DraftEvent, DraftScore, MatchDraft } from "./editor"
