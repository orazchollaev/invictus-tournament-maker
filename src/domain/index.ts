// domain/index.ts
export type { DrawRules, TransferDeal } from "./types/tournament"
export {
  uid,
  groupLetter,
  groupName,
  shuffle,
  shuffleWith,
  makeRng,
  randomSeed,
  getRoundName,
} from "./core/utils"
export {
  buildPots,
  buildPlayoffPots,
  validatePots,
  computeDrawPlan,
  computeCrossDrawPlan,
  swissPlan,
} from "./draw/drawCeremony"
export {
  isSwiss,
  isPureLeague,
  isLeagueLike,
  isGroupFormat,
  isBracketOnly,
  isCustomFormat,
} from "./formats/kinds"
export {
  SWISS_MIN_TEAMS,
  buildSwissPots,
  validateSwissConfig,
  clampSwissOpponentCount,
  buildSwissPairings,
} from "./formats/swissPairing"
export { assignHomeAway, packSwissRounds, buildSwissMatchdays } from "./formats/swissFixture"
export { buildSwissLeague, createSwissTournament } from "./formats/swiss"
export type { SwissPairing } from "./formats/swissPairing"
export type { SwissDrawInput, CreateSwissOptions } from "./formats/swiss"
export type {
  Pot,
  DrawStep,
  DrawPlan,
  DrawMode,
  CeremonyKind,
  CeremonyContext,
} from "./draw/drawCeremony"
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
} from "./simulation/tactics"
export type { TacticProfile } from "./simulation/tactics"
export {
  MAX_SUBSTITUTIONS,
  benchFor,
  onPitchFor,
  applySubstitution,
  bestReplacement,
  resolveInjury,
  liveFatigueByPlayer,
} from "./simulation/liveSubs"
export { liveTeamStats } from "./simulation/liveStats"
export { MATCHUP_POWER, SHAPE_FAMILY, matchupPower, tacticalMatchup } from "./simulation/matchup"
export type { Matchup, MatchupVerdict } from "./simulation/matchup"
export {
  createLiveMatch,
  advanceMinute,
  playToEnd,
  endMinute,
  setTactics,
  decideAiTactics,
  finishLiveMatch,
} from "./simulation/liveMatch"
export type { LiveMatchState, LiveSide, LiveTactics, Side } from "./simulation/liveState"
export type { CreateLiveMatchInput } from "./simulation/liveMatch"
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
} from "./simulation/simulation"
export {
  decideKnockoutResult,
  extraTimeGoalsOf,
  isAggregateLevel,
  leg2Offset,
} from "./simulation/knockout"
export type { KnockoutDecision, AggregateOffset } from "./simulation/knockout"
export { rollShootout, reconstructShootout, REGULATION_KICKS } from "./simulation/shootout"
export type { ShootoutOutcome, ShootoutKickOutcome, ShootoutSide } from "./simulation/shootout"
export {
  REGULATION_MINUTES,
  EXTRA_TIME_MINUTES,
  FULL_TIME_MINUTES,
  HALF_TIME_MINUTE,
  EXTRA_TIME_HALF_MINUTE,
  MAX_STOPPAGE,
  PERIOD_END,
  PERIOD_START,
} from "./core/periods"
export type { MatchPeriod } from "./core/periods"
export { tournamentAdjustments, fixtureAdjustments } from "./simulation/form"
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
} from "./simulation/discipline"
export {
  INJURY_CHANCE,
  INJURY_MIN_MATCHES,
  INJURY_MAX_MATCHES,
  rollInjuryDuration,
  computeInjuryAvailability,
  tournamentInjuryMatches,
  unavailablePlayersByMatch,
} from "./simulation/injuries"
export type { InjuryMatch, InjuryAvailability } from "./simulation/injuries"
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
} from "./simulation/fatigue"
export {
  MORALE_STEP,
  MORALE_MAX,
  MORALE_STREAK_WINDOW,
  computeMoraleAdjustments,
} from "./simulation/morale"
export { setTableConfig, getTiebreaker } from "./core/tableConfig"
export {
  TIEBREAKER_CRITERIA,
  DEFAULT_TIEBREAKER,
  normalizeTiebreaker,
  sameTiebreaker,
} from "./core/tiebreak"
export { isFinalRound, knockoutHomeAdvantage, matchHomeAdvantage, phaseVenue } from "./core/venue"
export { setPowerResolver, resolvePower } from "./core/power"
export {
  computeAwards,
  TOT_FORMATION,
  type TournamentAwards,
  type TeamAward,
  type PlayerAward,
  type FairPlayAward,
  type BiggestWinAward,
  type TeamOfTournamentSlot,
} from "./season/awards"
export {
  applyDrawRules,
  drawGroupsWithRules,
  enforceFirstRound,
  groupRulesFeasible,
  pairApart,
  type DrawRulesOutcome,
} from "./draw/drawRules"
export {
  computeEloRatings,
  dynamicPower,
  eloDelta,
  eloPowerShift,
  seedRating,
  type EloChange,
  type EloRow,
} from "./season/elo"
export {
  planTransferWindow,
  applyTransferDeals,
  type TransferPlayer,
  type TransferTeam,
} from "./season/transfers"
export { groupSeasons } from "./season/groupSeasons"
export {
  getWinnerId,
  getLoserId,
  propagateWinners,
  buildBracketRounds,
  buildEmptyBracketRounds,
  buildPureBracket,
  KNOCKOUT_STAGES,
  stageForDistance,
  resolveRoundLegMode,
  applyLegModes,
  applyThirdPlaceLegMode,
  setAwayGoalsRule,
} from "./formats/bracket"
export {
  DOUBLE_ELIM_MIN_TEAMS,
  doubleElimLayout,
  sectionOfRound,
  finalizeBracket,
  doubleElimWinnerId,
  doubleElimPlacements,
  doubleElimDecidingMatch,
  isDoubleElim,
} from "./formats/doubleElim"
export type { BracketSection } from "./formats/doubleElim"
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
  simulateKnockoutTie,
  simulateKnockoutAll,
  simulateThirdPlaceTie,
  hasTieFrom,
  propagateHost,
} from "./formats/knockoutOps"
export { propagateRedraw, roundDecided, roundIsDrawn, roundPairs } from "./formats/redraw"
export type { SimulateAllOptions } from "./formats/knockoutOps"
export type { ScoringHost, GroupHost, LeagueHost, KnockoutHost } from "./core/hosts"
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
} from "./formats/groups"
export {
  createTournament,
  createLeague,
  createMultiTierLeague,
  legModeToCount,
} from "./formats/tournament"
export type { CreateTournamentOptions } from "./formats/tournament"
export { blankStanding } from "./core/standings"
export { isFinished, matchProgress, resetTournamentResults } from "./phases/progress"
export { crossPlayoffOrder, seedBracketFromGroups } from "./formats/seedBracket"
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
  allTiersDone,
  getTiersWinner,
  isTierDone,
} from "./formats/league"
export {
  getLeaguePlayoffData,
  setLeaguePlayoffData,
  isTopTierDone,
  canStartLeaguePlayoff,
  getLeaguePlayoffQualifierIds,
  seedLeaguePlayoffBracket,
  computeLeaguePlayoffPlan,
} from "./formats/leaguePlayoff"
export {
  forEachMatch,
  allMatches,
  playedMatches,
  hasPlayedMatch,
  matchesForTeam,
  isBye,
} from "./core/matchIterator"
export type { MatchEntry, MatchSource, PhaseRef } from "./core/matchIterator"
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
  phaseIntakeSizes,
  phaseEntrantCount,
  playoffRoundCount,
  playoffWinnerCount,
  phaseSeedMode,
  isDoubleElimPhase,
} from "./phases/graph"
export {
  groupQualifierIds,
  phaseStandingIds,
  isPhaseComplete,
  resolvePhaseQualifiers,
} from "./phases/qualifiers"
export {
  setFixtureResult,
  clearFixtureResult,
  simulateFixture,
  simulateMatchday,
  simulateStage,
  stageOfPhase,
  fixtureRefOf,
  sidesOf,
} from "./phases/stages"
export type { FixtureRef, MatchdayRef, Score, StageRef } from "./phases/stages"
export { validatePhaseGraph, isPhaseGraphValid } from "./phases/validateGraph"
export {
  phaseScoring,
  groupHostOf,
  leagueHostOf,
  knockoutHostOf,
  recalcPhase,
} from "./phases/phaseHosts"
export { buildPhase, playoffSlotOrder, playoffPhaseDraw } from "./phases/buildPhase"
export {
  resetPhase,
  clearPhaseResults,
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
  entryFieldIds,
  phaseEntrantsReady,
  setPhaseEntrants,
  phaseFieldIds,
  phaseAwaitsEntrants,
  isPhaseLocked,
  startedDownstream,
  reopenPhase,
} from "./phases/advance"
export type { PhaseGraphError } from "./phases/validateGraph"
export {
  defaultPhaseConfig,
  createPhase,
  createPhaseEdge,
  createCustomTournament,
  clonePhaseGraph,
  repairSwissPhases,
} from "./phases/phaseFactory"
export type {
  PhaseScoringDefaults,
  CreatePhaseOptions,
  CreateCustomOptions,
} from "./phases/phaseFactory"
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
} from "./season/promotion"
export type { SeasonMoves } from "./season/promotion"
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
} from "./season/schedule"
export type { CalendarEntry } from "./season/schedule"
export {
  PREDICTION_POINTS,
  reachSize,
  reachCount,
  predictionShape,
  scorePredictions,
  tableDone,
  reachedRound,
  hasPicks,
  encodePicks,
  decodePicks,
  normalizePicks,
} from "./season/predictions"
export type { PredictionShape, PredictionScore, PredictionTable } from "./season/predictions"
export { FORMAT_TEMPLATES } from "./phases/formatTemplates"
export type { FormatTemplate, PortableFormat, TemplatePhaseNames } from "./phases/formatTemplates"
export {
  MAX_LINK_PLACES,
  finalRanking,
  latestFinishedSeason,
  linkedEntrants,
  applyLinkedEntrants,
  nextSeasonField,
  linkIntakes,
  normalizeLinks,
} from "./season/competitionLinks"
export type { LinkIntake } from "./season/competitionLinks"

export { previousDrawOrder } from "./draw/previousDraw"
