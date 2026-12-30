// domain/types/tournament.ts
import type { PlayerPosition } from "@/domain/types/player"
import type { Formation, PlayStyle } from "@/domain/types/team"

export type LegMode = "single" | "double" | "triple" | "quadruple" | "sextuple"
/**
 * What separates teams level on points, in order. Points always decide first;
 * the team id settles anything the list leaves level. See domain/core/tiebreak.ts.
 */
export type TiebreakerCriterion = "h2h" | "gd" | "gf" | "awayGoals" | "wins" | "fairPlay" | "lots"
export type Tiebreaker = TiebreakerCriterion[]
/** The two presets builds before the ordered list saved. Read through normalizeTiebreaker. */
export type LegacyTiebreaker = "head-to-head" | "goal-diff"

// Named knockout stages, keyed by distance from the final (1 = semifinal, … 5+ = r64).
// Independent of actual bracket size — see domain/formats/bracket.ts:stageForDistance.
export type KnockoutStage = "r64" | "r32" | "r16" | "quarterfinal" | "semifinal"

// ─── Match events & statistics ───────────────────────────────────
// Events hang off MatchResult, which is the one shape shared by every
// container: knockout legs, group matches, league matches, third place.
// One optional field therefore covers all formats.

export type MatchEventType = "goal" | "ownGoal" | "penGoal" | "penMiss" | "yellow" | "red" | "sub"

export interface MatchEvent {
  minute: number // 1-90 (90+ in stoppage), or 91-120 when the tie went to extra time
  type: MatchEventType
  side: "home" | "away" // the side the event is credited to
  /**
   * For every type but "sub": the player the event happened to.
   * For "sub": the player coming ON. null on either field means an
   * unfilled squad slot, never aggregated.
   */
  playerId: string | null
  /** For "sub", the player going OFF. For a goal, the assist (if any). */
  assistId?: string | null
}

export interface PlayerMatchLine {
  playerId: string | null
  side: "home" | "away"
  position: PlayerPosition
  goals: number
  assists: number
  yellow: number
  red: number
  saves?: number // goalkeepers only
  conceded?: number // goalkeepers only
  cleanSheet?: boolean // goalkeepers and defenders
  rating: number // 1.0-10.0, one decimal
  /**
   * Present only when this player was part of a substitution — either the
   * one who came off or the one who came on. Its absence means all 90 (or
   * 120) minutes; the two lines sharing a slot always sum to the full match.
   */
  minutesPlayed?: number
}

/** One in-match substitution, home or away. */
export interface Substitution {
  minute: number
  side: "home" | "away"
  outPlayerId: string | null // null = an Unknown slot went off
  inPlayerId: string | null // null = replaced by another Unknown slot
  position: PlayerPosition
  reason?: "tactical" | "injury"
  /** Present only when `reason` is "injury": his team's next N matches he is ruled out of. */
  injuryMatches?: number
}

/** Team-level colour, simulated from the power gap and the score. */
export interface TeamMatchStats {
  possession: number // home share, 0-100; away is the remainder
  shots: [number, number]
  onTarget: [number, number]
  corners: [number, number]
  fouls: [number, number]
  /** Expected goals, one decimal. Driven by shot volume/quality, not by the actual goals scored. */
  xg: [number, number]
  /** Clear-cut chances, a subset of onTarget. */
  bigChances: [number, number]
  offsides: [number, number]
}

/** One kick of a penalty shootout, in the order it was taken. */
export interface ShootoutKick {
  order: number // 1-based, alternating home/away
  side: "home" | "away"
  playerId: string | null
  scored: boolean
}

export interface MatchStats {
  events: MatchEvent[]
  lines: PlayerMatchLine[]
  team: TeamMatchStats
  /** Only set when the tie went to a shootout. */
  shootout?: ShootoutKick[]
  /** In-match substitutions, both sides, minute order. */
  substitutions?: Substitution[]
}

/**
 * A sending-off, rolled *before* the score rather than decorated onto it
 * afterwards. Stored on the result so the scoreline, the timeline and the
 * next match's discipline penalty all read the same dismissal.
 */
export interface RedCard {
  side: "home" | "away"
  minute: number // 1-90; extra-time dismissals stay cosmetic and live in stats only
}

export interface MatchResult {
  /** Final score. Includes extra-time goals when the tie went that far. */
  home: number
  away: number
  /**
   * The score at 90'. Set only when the tie went to extra time, so its
   * presence is what "a.e.t." means — every other result ended in normal
   * time. Group and league matches never have it: extra time is only ever
   * played where a winner is required.
   */
  ft?: { home: number; away: number }
  penHome?: number
  penAway?: number
  /**
   * Dismissals that were part of simulating this result. Absent on a
   * hand-entered score and on anything played before v2.7.0 — the event
   * generator then rolls its own reds, which stay purely cosmetic.
   */
  reds?: RedCard[]
  /**
   * undefined — not generated yet; `ensureMatchStats` will fill it.
   * null      — played before v2.2.0; deliberately never generated.
   * string    — the report, packed (see domain/events/packStats.ts). A full
   *             report is ~6 KB as an object; across a 60-team league that
   *             alone was ~19 MB. Read it with `statsOf(result)`, never
   *             directly.
   * object    — an unpacked report from an older build, repacked on load.
   */
  stats?: string | MatchStats | null
}

export interface Match {
  id: string
  homeId: string | null
  awayId: string | null
  result: MatchResult | null
  // undefined = single-leg, null = double-leg leg2 not yet played, object = played
  leg2Result?: MatchResult | null
  /**
   * Two-legged tie decided on away goals when level on aggregate after leg 2's
   * ninety (and extra time) — before any kicks. Set per tie when it is built,
   * from the tournament's `awayGoals` setting.
   */
  awayGoals?: boolean
  /** Hand-set calendar date (yyyy-mm-dd) and venue; unset follows the tournament schedule. */
  date?: string
  venue?: string
}

export interface Round {
  name: string
  matches: Match[]
  /** Paired by a draw among the previous round's winners (see domain/formats/redraw.ts). */
  drawn?: boolean
}

// ─── Group Stage ────────────────────────────────────────────────
export interface GroupMatch {
  id: string
  homeId: string
  awayId: string
  result: MatchResult | null
  /** Hand-set calendar date (yyyy-mm-dd) and venue; unset follows the tournament schedule. */
  date?: string
  venue?: string
}

export interface GroupStanding {
  teamId: string
  played: number
  won: number
  drawn: number
  lost: number
  gf: number // goals for
  ga: number // goals against
  gd: number // goal difference
  pts: number
}

export interface Group {
  name: string // "Group A", "Group B", …
  teamIds: string[]
  matches: GroupMatch[]
  standings: GroupStanding[]
}

// ─── League ──────────────────────────────────────────────────────
export interface LeagueMatchday {
  name: string // "Matchday 1", "Matchday 2", …
  matches: GroupMatch[]
}

export interface League {
  matchdays: LeagueMatchday[]
  standings: GroupStanding[]
  legMode: LegMode
}

export type LeaguePlayoffSeedMode = "seeded" | "random" | "manual"

export interface LeaguePlayoff {
  enabled: boolean
  qualifierCount: number // top N of the final table make the playoff
  seedMode: LeaguePlayoffSeedMode
  started: boolean // true once the playoff bracket has been seeded — locks settings
}

/**
 * Swiss league-phase settings (only when format === "swiss").
 *
 * The fixture itself lives in the ordinary `league` container, so every league
 * helper (standings, tiebreakers, result entry, simulation, playoff seeding,
 * match iteration, history) works on a Swiss tournament unchanged. Only the
 * fixture *generation* differs: instead of a full round-robin, each team faces
 * `opponentCount` distinct opponents drawn from pots.
 *
 * Legs per opponent are read from `league.legMode`; the draw method from
 * `drawType` ("random" | "seeded" — Swiss has no manual draw).
 */
export interface SwissConfig {
  opponentCount: number // how many DISTINCT opponents each team faces
  potCount: number // 1 = no pots; >1 = power-ranked pots with an equal quota each
  balanceHomeAway: boolean // best-effort even split of home/away games
  seed: number // RNG seed the draw was generated with, so it can be reproduced
}

export interface LeagueTier {
  name: string // "Division 1", "Division 2", …
  teamIds: string[]
  league: League
  playoff?: LeaguePlayoff // only ever set on tiers[0] (top tier)
}

// ─── Manager mode ────────────────────────────────────────────────
/**
 * One team in this tournament is run by the user rather than simulated.
 *
 * Per tournament, not per team: the same club can be yours in the league and
 * an opponent in the cup. A new season carries it forward, because managing a
 * side is a commitment to a campaign rather than to a fixture.
 */
/**
 * One starting-XI slot as the manager set it up: a fixed spot in the
 * formation (its position and index within that position) holding at most
 * one player. The slot itself is what is real — a player id is just what
 * currently occupies it — so a formation change can reconcile the array by
 * shape instead of guessing which flat ids still make sense.
 */
export interface ManagerLineupSlot {
  position: PlayerPosition
  playerId: string | null
}

export interface ManagerState {
  teamId: string
  /** The user's default set-up, seeded from the club's own coach. */
  formation: Formation
  style: PlayStyle
  startedAt: number
  /**
   * Starting-XI picks, one entry per formation slot, in the same order
   * `FORMATIONS[formation]` lays them out. Unset, short, or holding empty
   * slots falls back to the usual formation-and-power pick for the rest.
   */
  lineup?: ManagerLineupSlot[]
}

// ─── Custom format: phase graph ──────────────────────────────────
/**
 * A custom tournament is a graph of phases rather than one fixed shape.
 *
 * Each phase holds its fixture in the *same* containers every other format
 * uses (`groups`, `league`, `rounds`, `thirdPlaceMatch`), which is what lets
 * the engine's group/league/bracket helpers, the match iterator, manager mode
 * and the stats sweep work on a phase without knowing it is one.
 */
export type PhaseKind = "group" | "league" | "swiss" | "knockout" | "playoff"

/** How a phase's incoming qualifiers are arranged into its fixture. */
export type PhaseSeedMode = "seeded" | "random"

/**
 * A group phase says who advances the way a group stage does — so many per
 * group, plus so many wildcards — rather than by naming finishing places. Its
 * outgoing edge carries exactly those qualifiers and has no range of its own;
 * a table phase (league, swiss) is where picking places belongs.
 */
export interface PhaseGroupConfig {
  groupCount: number
  /** How many advance from each group. */
  qualifiersPerGroup: number
  /** Best N teams finishing one place below the automatic spots. */
  wildcardCount: number
  legMode: LegMode
  seedMode: PhaseSeedMode
  tiebreaker: Tiebreaker
  winPoints: number
  drawPoints: number
  lossPoints: number
}

export interface PhaseLeagueConfig {
  legMode: LegMode
  /**
   * Bottom N of the final table drop out of the tournament at season end. The
   * new season asks who takes their places. 0 or unset = no relegation.
   */
  relegationCount?: number
  tiebreaker: Tiebreaker
  winPoints: number
  drawPoints: number
  lossPoints: number
}

export interface PhaseSwissConfig {
  opponentCount: number
  potCount: number
  legMode: LegMode
  balanceHomeAway: boolean
  seed: number
  tiebreaker: Tiebreaker
  winPoints: number
  drawPoints: number
  lossPoints: number
}

export interface PhaseKnockoutConfig {
  /** Double elimination: a losers bracket and a grand final with a reset. */
  doubleElim?: boolean
  seedMode: PhaseSeedMode
  hasThirdPlace: boolean
  knockoutLegMode: LegMode
  roundLegModes: Partial<Record<KnockoutStage, LegMode>>
  finalLegMode: LegMode
  thirdPlaceLegMode: LegMode
  /** A one-off final is played on neutral ground: no home edge for either side. */
  neutralFinal?: boolean
  /** Each round after the first is drawn afresh from the winners (domain/formats/redraw.ts). */
  redrawRounds?: boolean
}

/**
 * A play-off: one or more elimination rounds whose survivors move on, rather
 * than a bracket played down to a champion. The Champions League's knockout
 * play-off round is the shape — 9th to 24th meet in two-legged ties and the
 * winners join the top eight in the round of 16.
 *
 * Its standing is the winners first, then the losers, so an edge naming places
 * 1–8 out of a sixteen-team play-off carries the winners and 9–16 the losers.
 */
export interface PhasePlayoffConfig {
  /** Elimination rounds played before the survivors move on. 1 = a single round of ties. */
  roundCount: number
  /** seeded = best against worst (1 v 16, 2 v 15 …); random = an open draw. */
  seedMode: PhaseSeedMode
  legMode: LegMode
}

/**
 * Where teams joining a phase directly sit in its draw, relative to the teams
 * arriving from earlier phases:
 * - top: ahead of every qualifier, the way top seeds enter a later round.
 * - power: everyone ranked together by strength.
 * - bottom: behind every qualifier.
 */
export type EntrantPlacement = "top" | "power" | "bottom"

/**
 * Teams that join a phase directly instead of qualifying into it. The number
 * is fixed with the graph, so every size downstream can be checked up front;
 * which teams they are is picked when the phase starts.
 */
export interface PhaseEntrants {
  count: number
  placement: EntrantPlacement
}

/**
 * Discriminated by `kind` so a phase's config can never be read as the wrong
 * shape — the whole point of storing five different sets of options in one
 * array.
 */
export type PhaseConfig =
  | { kind: "group"; group: PhaseGroupConfig }
  | { kind: "league"; league: PhaseLeagueConfig }
  | { kind: "swiss"; swiss: PhaseSwissConfig }
  | { kind: "knockout"; knockout: PhaseKnockoutConfig }
  | { kind: "playoff"; playoff: PhasePlayoffConfig }

/**
 * One connection in the blueprint: which slice of a phase's final standing
 * moves on, and where to.
 *
 * `fromRank`/`toRank` are 1-based and inclusive, so {1,2} means the top two.
 * Putting the range on the edge rather than a single count on the phase is
 * what allows one table to split two ways — 1-2 into the cup, 3-4 into a
 * secondary bracket.
 *
 * Ignored when the source is a group phase: there the config's qualifiers and
 * wildcards decide, and the phase has a single outgoing edge carrying them.
 */
export interface PhaseEdge {
  id: string
  fromPhaseId: string
  toPhaseId: string
  fromRank: number
  toRank: number
  /**
   * Out of a play-off only: the edge carries its winners or its losers, and the
   * places follow from the play-off's field size whenever it is measured. The
   * stored ranks are then only a snapshot — they would go stale the moment the
   * play-off's intake changed.
   */
  carries?: PhaseEdgeCarries
}

export type PhaseEdgeCarries = "winners" | "losers"

export type PhaseStatus = "pending" | "active" | "done"

export interface TournamentPhase {
  id: string
  /** The user's own label. Never passed through i18n. */
  name: string
  kind: PhaseKind
  /**
   * Marks this phase as the one that decides the tournament. More than one
   * terminal phase is allowed (a main cup plus a consolation bracket), so
   * which of them crowns the winner has to be said explicitly.
   */
  isFinal?: boolean
  /**
   * Set only on a multi-tier league's promotion play-off: the index of the
   * lower division whose table it is drawn from. Such a phase lives in
   * `t.phases` with no edges, purely so the custom format's knockout
   * plumbing (result entry, simulation, fixtures, stats) carries it.
   */
  promotionTier?: number
  /** Blueprint canvas position. Presentation only. */
  pos: { x: number; y: number }
  config: PhaseConfig
  /** Teams that join this phase directly. Never set on the entry phase. */
  entrants?: PhaseEntrants
  /**
   * The teams picked for those places. Kept through a reset and into the next
   * season as the suggestion the picker opens with; they only count as part of
   * the tournament (`t.teamIds`) once the phase has started.
   */
  entrantIds?: string[]
  /** Teams seeded into this phase. Empty until its sources have resolved. */
  teamIds: string[]
  status: PhaseStatus

  // Fixture containers — exactly the one that fits `kind` is set.
  groups?: Group[]
  /** league and swiss both live here, exactly as the top-level format does. */
  league?: League
  rounds?: Round[]
  thirdPlaceMatch?: Match
}

/** Category caps for draws; see domain/draw/drawRules.ts. */
export interface DrawRules {
  /** The team category the rules read, e.g. "Confederation". */
  categoryKey: string
  /** Most teams sharing a value in one group. */
  maxPerGroup: number
  /** Per-value limits that differ from maxPerGroup, e.g. { UEFA: 2 }. */
  limits?: Record<string, number>
  /** Teams sharing a value cannot be paired in the first knockout round. */
  separateFirstRound?: boolean
}

/** One signing of a transfer window; see domain/season/transfers.ts. */
export interface TransferDeal {
  /** The signing. */
  playerId: string
  /** Where he came from: a club id, or "" when he was a free agent. */
  fromTeamId: string
  toTeamId: string
  /** The buyer's player who went the other way: to the selling club, or released. */
  swappedId: string
}

// ─── Tournament ──────────────────────────────────────────────────
export type TournamentFormat = "bracket" | "group+bracket" | "league" | "swiss" | "custom"

export type PlayoffSeedMode = "cross" | "no-same-group" | "random" | "manual"
export type DrawType = "random" | "seeded" | "manual"

export interface Tournament {
  id: string
  name: string
  season: number
  format: TournamentFormat
  teamIds: string[]

  // bracket-only / knockout phase
  rounds: Round[]
  winnerId: string | null

  // group stage (only when format === "group+bracket")
  groups?: Group[]
  groupsDone?: boolean // true once bracket has been seeded from groups
  qualifiersPerGroup?: number // how many teams advance per group (default 2)
  playoffSeedMode?: PlayoffSeedMode // how groups feed into the bracket
  drawType?: DrawType // draw method used at creation/season-start

  hasThirdPlace?: boolean
  thirdPlaceMatch?: Match

  /**
   * Knockout is double elimination: `rounds` holds winners, losers, grand
   * final and reset flat (see domain/formats/doubleElim.ts). Never with a third-place tie.
   */
  doubleElim?: boolean
  /**
   * Every knockout round after the first is drawn afresh from the previous
   * round's winners instead of following the bracket path (domain/formats/redraw.ts).
   * Bracket, group+bracket knockout and the league play-off. Never with doubleElim.
   */
  redrawRounds?: boolean

  groupLegMode?: LegMode
  knockoutLegMode?: LegMode // fallback default for any stage not overridden in roundLegModes
  finalLegMode?: LegMode
  roundLegModes?: Partial<Record<KnockoutStage, LegMode>> // per-stage overrides (r64…semifinal)
  thirdPlaceLegMode?: LegMode

  tiebreaker?: Tiebreaker
  /** Two-legged knockout ties level on aggregate go to the side with more away goals. */
  awayGoals?: boolean

  /**
   * This tournament's home edge, 0-20 power. Unset follows the app-wide
   * setting, so a tournament only carries one when it was asked to differ.
   */
  homeAdvantage?: number
  /**
   * A one-off final — the bracket's, or the league playoff's — is played on
   * neutral ground. A two-legged final keeps its home and away legs.
   */
  neutralFinal?: boolean

  // league (only when format === "league")
  league?: League
  leaguePlayoff?: LeaguePlayoff // single-tier league playoff (mirrors LeagueTier.playoff)

  // swiss (only when format === "swiss") — the fixture lives in `league` above
  swiss?: SwissConfig

  // wildcard slots: best N teams at rank `qualifiersPerGroup` across all groups
  wildcardCount?: number

  // multi-tier league (array of tiers ordered top→bottom, replaces single `league` when set)
  tiers?: LeagueTier[]
  // how many teams swap directly between adjacent tiers at season end (0 = none)
  promotionCount?: number
  /**
   * Size of each lower division's promotion play-off (0/unset = none): the
   * places right below the direct promotion spots play a knockout and its
   * winner goes up too, taking one more team down from the division above.
   * See domain/season/promotion.ts.
   */
  promotionPlayoffSize?: number

  // scoring points (group+bracket and league formats)
  winPoints?: number
  drawPoints?: number
  lossPoints?: number

  // custom format (only when format === "custom"): the phase graph. The
  // top-level `rounds`/`groups`/`league` stay empty — every fixture lives
  // inside a phase instead.
  phases?: TournamentPhase[]
  phaseEdges?: PhaseEdge[]

  // one team run by the user rather than simulated (see ManagerState)
  manager?: ManagerState

  /**
   * Runs a transfer window before every new season (domain/season/transfers.ts).
   * Chosen when the tournament is created and carried from season to season.
   */
  autoTransfers?: boolean
  /** The window that ran before this season started, for the transfers sheet. */
  transfers?: TransferDeal[]

  // per-team adjustments for this season only (reset on new season)
  teamPointAdjustments?: Record<string, number> // +/- table points per team
  teamPowerAdjustments?: Record<string, number> // +/- power rating per team

  /**
   * Category caps for group draws and keeping a category apart in the first
   * knockout round (domain/draw/drawRules.ts). Carried from season to season.
   */
  drawRules?: DrawRules

  /** Fixture calendar: matchday dates and host venues (domain/season/schedule.ts). */
  schedule?: FixtureSchedule
  /** The predictions game: the user's picks and any friends' to compare against. */
  predictions?: TournamentPredictions
  /** Linked competitions feeding this one's next season, and who got in through them this season. */
  links?: CompetitionLink[]
  linkedTeamIds?: string[]

  /** Its colour, #rrggbb or #rrggbb/#rrggbb with a second one picked too, shared by every season. Unset takes one from the name (shared/constants/tournamentColors.ts). */
  color?: string

  createdAt: number
}

/** What a shared image shows. */
export type ShareImageKind = "poster" | "champion" | "odds" | "awards"

/** Standard (full poster, square card) or a 1080×1920 story for Shorts, Reels and TikTok. */
export type ShareImageFormat = "standard" | "story"

/** The tournament calendar: matchday N falls on startDate + N x daysBetween. */
export interface FixtureSchedule {
  /** yyyy-mm-dd */
  startDate: string
  daysBetween: number
  /** Host stadiums, used in turn. */
  venues?: string[]
}

/** One player's calls for the predictions game (domain/season/predictions.ts). */
export interface PredictionPicks {
  champion?: string
  /** Called finishing order per table: group index as a string, or "league". */
  tables?: Record<string, string[]>
  /** Teams called to reach each round, keyed by distance from the final (0 = final). */
  reach?: Record<string, string[]>
}

export interface TournamentPredictions {
  picks: PredictionPicks
  /** Friends' picks pasted in from their share codes, to compare scores. */
  friends?: { name: string; picks: PredictionPicks }[]
}

/**
 * Places `fromRank`-`toRank` (1-based, inclusive) of competition `source`
 * enter this one when its next season is built (domain/season/competitionLinks.ts).
 * `source` is the competition's name, which every one of its seasons shares.
 */
export interface CompetitionLink {
  id: string
  source: string
  fromRank: number
  toRank: number
}
