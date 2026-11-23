// engine/index.ts
export {
  uid,
  groupLetter,
  groupName,
  shuffle,
  shuffleWith,
  makeRng,
  randomSeed,
  getRoundName,
} from "./utils"
export {
  buildPots,
  buildPlayoffPots,
  validatePots,
  computeDrawPlan,
  computeCrossDrawPlan,
  swissPlan,
} from "./drawCeremony"
export {
  isSwiss,
  isPureLeague,
  isLeagueLike,
  isGroupFormat,
  isBracketOnly,
  isCustomFormat,
} from "./formats"
export {
  SWISS_MIN_TEAMS,
  buildSwissPots,
  validateSwissConfig,
  clampSwissOpponentCount,
  buildSwissPairings,
  assignHomeAway,
  packSwissRounds,
  buildSwissMatchdays,
  buildSwissLeague,
  createSwissTournament,
} from "./swiss"
export type { SwissPairing, SwissDrawInput, CreateSwissOptions } from "./swiss"
export type {
  Pot,
  DrawStep,
  DrawPlan,
  DrawMode,
  CeremonyKind,
  CeremonyContext,
} from "./drawCeremony"
export {
  FORMATIONS,
  FORMATION_LIST,
  PLAY_STYLES,
  DEFAULT_FORMATION,
  DEFAULT_STYLE,
  COACH_POWER_SWING,
  MIN_LAMBDA_MULTIPLIER,
  MAX_LAMBDA_MULTIPLIER,
  coachPowerBonus,
  tacticsProfile,
  teamProfile,
  teamFormation,
  lambdaMultipliers,
  aiStyleFor,
} from "./tactics"
export type { TacticProfile } from "./tactics"
export {
  MAX_SUBSTITUTIONS,
  createLiveMatch,
  advanceMinute,
  playToEnd,
  endMinute,
  setTactics,
  decideAiTactics,
  benchFor,
  onPitchFor,
  applySubstitution,
  finishLiveMatch,
  liveFatigueByPlayer,
} from "./liveMatch"
export type { LiveMatchState, LiveSide, LiveTactics, CreateLiveMatchInput, Side } from "./liveMatch"
export {
  simulateMatch,
  simulateExtraTime,
  matchLambdas,
  sideStrength,
  simulateShootoutOutcome,
  simulatePenaltyShootout,
  setSimConfig,
  getSimConfig,
  clampHomeAdvantage,
  isFormFactorEnabled,
  isRedCardImpactEnabled,
  isInjuriesEnabled,
  isFatigueFactorEnabled,
  isMoraleFactorEnabled,
  isInjuryFatigueImpactEnabled,
  computeFormAdjustments,
} from "./simulation"
export { decideKnockoutResult, extraTimeGoalsOf, isAggregateLevel, leg2Offset } from "./knockout"
export type { KnockoutDecision, AggregateOffset } from "./knockout"
export { rollShootout, reconstructShootout, REGULATION_KICKS } from "./shootout"
export type { ShootoutOutcome, ShootoutKickOutcome, ShootoutSide } from "./shootout"
export {
  REGULATION_MINUTES,
  EXTRA_TIME_MINUTES,
  FULL_TIME_MINUTES,
  HALF_TIME_MINUTE,
  EXTRA_TIME_HALF_MINUTE,
  MAX_STOPPAGE,
  PERIOD_END,
  PERIOD_START,
} from "./periods"
export type { MatchPeriod } from "./periods"
export { tournamentAdjustments, fixtureAdjustments } from "./form"
export {
  RED_CHANCE,
  RED_IN_MATCH_POWER_COST,
  RED_NEXT_MATCH_POWER_COST,
  RED_NEXT_MATCH_POWER_CAP,
  rollMatchReds,
  inMatchRedPenalty,
  extraTimeRedPenalty,
  redsOf,
  computeDisciplineAdjustments,
} from "./discipline"
export {
  INJURY_CHANCE,
  INJURY_MIN_MATCHES,
  INJURY_MAX_MATCHES,
  rollInjuryDuration,
  computeInjuryAvailability,
  tournamentInjuryMatches,
  unavailablePlayersByMatch,
} from "./injuries"
export type { InjuryMatch, InjuryAvailability } from "./injuries"
export {
  FATIGUE_DECAY_PER_MATCH,
  FATIGUE_FULL_MATCH_LOAD,
  FATIGUE_POSITION_LOAD,
  FATIGUE_MAX,
  FATIGUE_HISTORY_WINDOW,
  computeFatigueByPlayer,
  computeFatigueTeamAdjustments,
  fatigueAfterMinutes,
  averageFatigue,
  fatigueRatingPenalty,
  fatigueTeamPowerMalus,
  fatigueSampleWeightMultiplier,
  fatigueInjuryMultiplier,
} from "./fatigue"
export { MORALE_STEP, MORALE_MAX, MORALE_STREAK_WINDOW, computeMoraleAdjustments } from "./morale"
export { setTableConfig, getTiebreaker } from "./tableConfig"
export {
  TIEBREAKER_CRITERIA,
  DEFAULT_TIEBREAKER,
  normalizeTiebreaker,
  sameTiebreaker,
} from "./tiebreak"
export { isFinalRound, knockoutHomeAdvantage, matchHomeAdvantage, phaseVenue } from "./venue"
export { setPowerResolver, resolvePower } from "./power"
export {
  computeAwards,
  TOT_FORMATION,
  type TournamentAwards,
  type TeamAward,
  type PlayerAward,
  type FairPlayAward,
  type BiggestWinAward,
  type TeamOfTournamentSlot,
} from "./awards"
export {
  applyDrawRules,
  drawGroupsWithRules,
  enforceFirstRound,
  groupRulesFeasible,
  pairApart,
  type DrawRules,
  type DrawRulesOutcome,
} from "./drawRules"
export {
  computeEloRatings,
  dynamicPower,
  eloDelta,
  eloPowerShift,
  seedRating,
  type EloChange,
  type EloRow,
} from "./elo"
export {
  planTransferWindow,
  applyTransferDeals,
  type TransferDeal,
  type TransferPlayer,
  type TransferTeam,
} from "./transfers"
export {
  getWinnerId,
  getLoserId,
  propagateWinners,
  buildBracketRounds,
  buildEmptyBracketRounds,
  buildPureBracket,
  stageForDistance,
  resolveRoundLegMode,
  applyLegModes,
  applyThirdPlaceLegMode,
  setAwayGoalsRule,
} from "./bracket"
export {
  DOUBLE_ELIM_MIN_TEAMS,
  doubleElimLayout,
  sectionOfRound,
  finalizeBracket,
  doubleElimWinnerId,
  doubleElimPlacements,
  doubleElimDecidingMatch,
  isDoubleElim,
} from "./doubleElim"
export type { BracketSection } from "./doubleElim"
export {
  updateThirdPlaceSlotsIn,
  knockoutWinnerId,
  knockoutComplete,
  clearThirdPlaceTie,
  clearDownstreamFrom,
  settleKnockout,
  commitKnockoutResult,
  clearKnockoutResult,
  setKnockoutLeg2,
  clearKnockoutLeg2,
  decideLeg2Result,
  simulateKnockoutLeg1,
  simulateKnockoutLeg2,
  simulateKnockoutTie,
  simulateKnockoutRound,
  simulateKnockoutAll,
  simulateThirdPlaceTie,
  hasTieFrom,
  propagateHost,
} from "./knockoutOps"
export { propagateRedraw, roundDecided, roundIsDrawn, roundPairs } from "./redraw"
export type { SimulateAllOptions } from "./knockoutOps"
export type { ScoringHost, GroupHost, LeagueHost, KnockoutHost } from "./hosts"
export {
  buildGroupFixture,
  recalcStandings,
  setGroupMatchResult,
  clearGroupMatchResult,
  simulateGroupMatch,
  simulateGroup,
  simulateGroupWeek,
  simulateAllGroups,
  simulateWeek,
  allGroupsDone,
  selectWildcards,
  comparableRecords,
} from "./groups"
export {
  createTournament,
  seedBracketFromGroups,
  crossPlayoffOrder,
  createLeague,
  createMultiTierLeague,
  legModeToCount,
} from "./tournament"
export {
  buildLeagueMatchdays,
  recalcLeagueStandings,
  setLeagueMatchResult,
  clearLeagueMatchResult,
  simulateLeagueMatch,
  simulateLeagueMatchday,
  simulateAllLeague,
  allLeagueDone,
  getLeagueWinner,
  setTierMatchResult,
  clearTierMatchResult,
  simulateTierMatch,
  simulateTierMatchday,
  simulateAllTier,
  simulateAllTiers,
  allTiersDone,
  getTiersWinner,
  isTierDone,
} from "./league"
export {
  getLeaguePlayoffData,
  setLeaguePlayoffData,
  isTopTierDone,
  canStartLeaguePlayoff,
  getLeaguePlayoffQualifierIds,
  seedLeaguePlayoffBracket,
  computeLeaguePlayoffPlan,
} from "./leaguePlayoff"
export {
  forEachMatch,
  allMatches,
  playedMatches,
  hasPlayedMatch,
  matchesForTeam,
  isBye,
} from "./matchIterator"
export type { MatchEntry, MatchSource, PhaseRef } from "./matchIterator"
export {
  PHASE_MIN_TEAMS,
  incomingEdges,
  outgoingEdges,
  entryPhases,
  terminalPhases,
  findPhase,
  topoOrder,
  edgeSize,
  edgeRange,
  inferPlayoffEdgeSets,
  edgeIntake,
  groupOutputCount,
  phaseOutputCount,
  groupQualifierIds,
  phaseIntakeSizes,
  validatePhaseGraph,
  isPhaseGraphValid,
  phaseScoring,
  groupHostOf,
  leagueHostOf,
  knockoutHostOf,
  buildPhase,
  resetPhase,
  clearPhaseResults,
  entryPhaseDrawOrder,
  recalcPhase,
  phaseStandingIds,
  isPhaseComplete,
  resolvePhaseQualifiers,
  canAdvanceTo,
  advancablePhases,
  phaseDestinations,
  seedPhaseFrom,
  incomingQualifierIds,
  refreshPhaseStatuses,
  finalPhase,
  customWinnerId,
  isCustomFinished,
  phaseOfMatch,
  phaseEntrantCount,
  playoffRoundCount,
  playoffWinnerCount,
  playoffSlotOrder,
  playoffPhaseDraw,
  phaseSeedMode,
  entryFieldIds,
  phaseEntrantsReady,
  setPhaseEntrants,
  phaseFieldIds,
  phaseAwaitsEntrants,
} from "./customPhases"
export type { PhaseGraphError } from "./customPhases"
export {
  defaultPhaseConfig,
  createPhase,
  createPhaseEdge,
  createCustomTournament,
  clonePhaseGraph,
} from "./phaseFactory"
export type { PhaseScoringDefaults, CreatePhaseOptions, CreateCustomOptions } from "./phaseFactory"
export {
  PROMOTION_PLAYOFF_SIZES,
  promotionPlayoffRange,
  relegationCountFor,
  maxPromotionCountFor,
  directPromotionCountFor,
  promotionPlayoffOf,
  syncPromotionPlayoffs,
  promotionPlayoffsDone,
  computeSeasonMoves,
  customRelegatedIds,
  suggestReplacements,
} from "./promotion"
export type { SeasonMoves } from "./promotion"
export {
  buildLineup,
  generateMatchStats,
  assembleMatchStats,
  generateTeamStats,
  computeRating,
  ensureMatchStats,
  markLegacyMatchStats,
  claimWatchedStats,
  pendingStatsJobs,
  computeStatsForJob,
  computeStatsForJobs,
  applyStatsResults,
  packStats,
  unpackStats,
  statsOf,
  packedStatsFor,
  pendingKey,
  stashWatchedMatch,
  claimWatchedMatch,
  dropWatchedMatch,
  clearPendingStats,
  FORMATION,
  LINEUP_SIZE,
  UNKNOWN_POWER,
  MIN_RATING,
  MAX_RATING,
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
} from "./events"
export type {
  Lineup,
  LineupSlot,
  SideState,
  MatchOutcome,
  RatingInput,
  WatchedMatch,
  DraftEvent,
  DraftScore,
  MatchDraft,
  PendingStatsJob,
  StatsJobResult,
} from "./events"
export {
  DEFAULT_MATCHDAY_GAP,
  addDays,
  isIsoDate,
  buildCalendar,
  calendarByMatch,
  calendarDays,
  normalizeSchedule,
} from "./schedule"
export type { CalendarEntry } from "./schedule"
export {
  PREDICTION_POINTS,
  reachSize,
  reachCount,
  predictionShape,
  scorePredictions,
  hasPicks,
  encodePicks,
  decodePicks,
  normalizePicks,
} from "./predictions"
export type { PredictionShape, PredictionScore, PredictionTable } from "./predictions"
export { FORMAT_TEMPLATES } from "./formatTemplates"
export type { FormatTemplate, PortableFormat, TemplatePhaseNames } from "./formatTemplates"
export {
  MAX_LINK_PLACES,
  finalRanking,
  latestFinishedSeason,
  linkedEntrants,
  applyLinkedEntrants,
  nextSeasonField,
  linkIntakes,
  normalizeLinks,
} from "./competitionLinks"
export type { LinkIntake } from "./competitionLinks"
