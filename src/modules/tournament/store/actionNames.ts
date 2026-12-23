// modules/tournament/store/actionNames.ts
//
// Actions the store's wrappers treat specially, by name.

/** Slice functions that only read. */
export const QUERIES: ReadonlySet<string> = new Set([
  "getById",
  "isTournamentFinished",
  "hasAnyResults",
  "isGroupsDone",
  "canStartPlayoff",
])

/**
 * Actions that would play the managed team's own match for it.
 *
 * Managing a side means managing all of its matches, so while one of them
 * is outstanding these do nothing at all. The guard lives here rather than
 * on the buttons because there are a dozen ways into a bulk simulation —
 * the fixture panel, the group card, the league view, the detail header —
 * and one of them would eventually be missed. The buttons are disabled as
 * well, so the user sees why; this is the backstop, not the explanation.
 */
export const SIMULATION_ACTIONS: ReadonlySet<string> = new Set([
  "simulateAll",
  "simulateRound",
  "simulateBracketMatch",
  "simulateLeg1",
  "simulateLeg2",
  "simGroupMatch",
  "simGroup",
  "simGroupWeek",
  "simAllGroups",
  "simWeek",
  "simLeagueMatch",
  "simLeagueMatchday",
  "simAllLeague",
  "simTierMatch",
  "simTierMatchday",
  "simAllTier",
  "simAllTiers",
  "simulateThirdPlace",
  // Custom format: the same rule, per phase. Missing one of these would
  // let a bulk button play the managed side's own phase fixture for them.
  "simPhaseGroupMatch",
  "simPhaseGroup",
  "simPhaseGroupWeek",
  "simPhaseWeek",
  "simAllPhaseGroups",
  "simPhaseLeagueMatch",
  "simPhaseLeagueMatchday",
  "simAllPhaseLeague",
  "simPhaseBracketLeg1",
  "simPhaseBracketLeg2",
  "simPhaseBracketMatch",
  "simPhaseBracketRound",
  "simAllPhaseBracket",
  "simPhaseThirdPlace",
  "simulateCustomTournament",
])

/** Actions that draw a knockout stage. */
export const BRACKET_SEED_ACTIONS: ReadonlySet<string> = new Set([
  "advanceToBracket",
  "advanceToBracketManual",
  "startLeaguePlayoffBracket",
  // Advancing into a custom phase is the same event: a stage has just been
  // drawn, so whatever it handed the manager plays itself out around them.
  "advancePhase",
  "advancePhaseManual",
])
