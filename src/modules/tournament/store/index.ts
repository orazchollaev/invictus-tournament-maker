// modules/tournament/store/index.ts
//
// Composition root. It owns the two pieces of state and wires the action
// slices together; the slices own the rules. Nothing here should grow a
// third responsibility -- if an action needs more than dispatching across
// slices, it belongs in a slice.
import { defineStore } from "pinia"
import { reactive, ref, watch, nextTick, toRaw } from "vue"
import type { Ref } from "vue"
import type { Tournament, Tiebreaker, LegMode } from "../types"
import {
  loadTournaments,
  saveTournament,
  saveTournamentNow,
  deleteTournamentRecord,
  saveIndex,
  loadPersistedMeta,
  saveMeta,
} from "../services/persistence"
import {
  createMultiTierLeague,
  getLeaguePlayoffData,
  canStartLeaguePlayoff,
  isLeagueLike,
  isCustomFormat,
  seedLeaguePlayoffBracket,
  markLegacyMatchStats,
  claimWatchedStats,
  pendingStatsJobs,
  computeStatsForJobs,
  applyStatsResults,
  planTransferWindow,
  applyTransferDeals,
  resolvePower,
} from "@/engine"
import type { MatchEntry } from "@/engine"
import { generateStatsInWorker } from "@/engine/events/statsWorkerClient"
import { useTeamsStore } from "@/modules/teams/store"
import { usePlayersStore } from "@/modules/players/store"
import { makeWithTournament, assertNoSliceCollisions } from "./helpers"
import { clonePlain, patchInto } from "./draft"
import { useCrudActions } from "./crud"
import { useBracketActions } from "./bracket"
import { useThirdPlaceActions } from "./third-place"
import { useGroupActions } from "./groups"
import { useDrawActions } from "./draw"
import { useLeagueActions } from "./league"
import { useLeaguePlayoffActions } from "./leaguePlayoff"
import { useScoringActions } from "./scoring"
import { useCalendarActions } from "./calendar"
import { usePredictionActions } from "./predictions"
import { useLinkActions } from "./links"
import { useManagerActions } from "./manager"
import { usePhasesActions } from "./phases"
import { hasPendingManagedFixture } from "../utils/managerFixtures"

export const useTournamentStore = defineStore(
  "tournament",
  () => {
    const tournaments = ref<Tournament[]>([])
    const active = ref<string | null>(null)
    /** Set once the pre-v2.2.0 archive has been stamped — see migrateLegacyMatchStats. */
    const statsMigrated = ref(false)

    /**
     * Whether it's safe to write. False while `hydrate()` is still loading —
     * without this guard, populating `tournaments.value` from storage would
     * immediately write every tournament straight back to where it just came
     * from, for no reason.
     */
    const hydrated = ref(false)

    /**
     * `tournaments` no longer goes through pinia-plugin-persistedstate-2 —
     * see persistence.ts for why. A shallow watcher on the list writes
     * tournaments being added or removed; edits to one mark it unsaved from
     * `mutate`, which every action runs through and which already knows
     * whether its patch changed anything.
     *
     * That used to be one deep watcher per tournament. A deep watcher re-walks
     * its whole object through the reactive proxies every time anything in it
     * changes — measured at ~75 ms per result in a 60-team league on a
     * desktop, after every single action — and the first walk turned every
     * stored match of every tournament into a proxy at launch.
     */
    const knownIds = new Set<string>()

    /**
     * Tournaments with changes that are not on disk. Edits are no longer written as
     * they happen: a big tournament costs a full serialise per write, and on a weak
     * Android WebView that is what runs it out of memory. The user saves from the
     * tournament page (`saveNow`) and is asked before leaving with unsaved changes.
     * A tournament being created or removed is still written at once, and every
     * unsaved one is written when the app goes to the background (see below).
     */
    const dirtyIds = reactive(new Set<string>())

    /**
     * Bumped each time an action changes a tournament. A view that aggregates a
     * whole tournament (player rankings, the participants table) reads this one
     * number to know when to recompute, and then reads the tournament raw --
     * through the proxies, the walk itself cost more than the arithmetic and
     * subscribed the view to every field of every match.
     */
    const revisions = reactive(new Map<string, number>())

    function revision(id: string): number {
      return revisions.get(id) ?? 0
    }

    // Watching `tournaments` (a ref) directly only fires when `.value` is
    // *reassigned* — never on `.push()`/`.splice()`, which is how every
    // create/delete in this store actually mutates it. A tournament being
    // added or removed silently missed this watcher entirely. Watching a
    // getter that reads each id instead ties the trigger to the one thing
    // that actually needs to be caught: the *set* of tournaments changing.
    // It also stays cheap and leaves content changes to `mutate`, which is
    // what `deep: true` here would have muddled.
    watch(
      () => tournaments.value.map((t) => t.id),
      () => {
        const list = tournaments.value
        const liveIds = new Set(list.map((t) => t.id))
        for (const id of knownIds) {
          if (!liveIds.has(id)) {
            knownIds.delete(id)
            dirtyIds.delete(id)
            dropUndo(id)
            if (hydrated.value) deleteTournamentRecord(id)
          }
        }
        for (const t of list) {
          if (!knownIds.has(t.id)) {
            knownIds.add(t.id)
            if (hydrated.value) void saveTournament(t)
          }
        }
        if (hydrated.value) saveIndex(list.map((t) => t.id))
      },
      { immediate: true }
    )

    /** Write one tournament to disk now. False if the write failed (it stays unsaved). */
    async function saveNow(id: string): Promise<boolean> {
      const t = tournaments.value.find((x) => x.id === id)
      if (!t) return false
      // Cleared first: an edit landing while the write is in flight marks it again.
      dirtyIds.delete(id)
      const ok = await saveTournamentNow(t)
      if (!ok) dirtyIds.add(id)
      return ok
    }

    function hasUnsaved(id: string): boolean {
      return dirtyIds.has(id)
    }

    // Android kills a backgrounded app without warning, and anything not yet
    // saved by hand would go with it — every result since the last Save. One
    // full write per unsaved tournament at the moment the app is hidden is the
    // cost the per-edit writes were dropped to avoid, paid once instead of on
    // every result.
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState !== "hidden") return
        for (const id of [...dirtyIds]) void saveNow(id)
      })
    }

    /**
     * Loads every tournament from its own record. Runs once, before mount
     * — see main.ts. A storage failure here used to be fatal for the whole
     * app (an unawaited rejection meant `app.mount` never ran, i.e. a
     * permanent blank screen) — starting empty is a far smaller loss than
     * that, and whatever else is on disk stays untouched for a later,
     * working launch to pick up.
     */
    async function hydrate() {
      // Must run before loadTournaments(): the first-run migration below
      // reads this same legacy key and then shrinks it, so active/statsMigrated
      // have to be read out of it first or they're lost.
      try {
        const meta = await loadPersistedMeta()
        active.value = meta.active
        statsMigrated.value = meta.statsMigrated
      } catch {}
      try {
        tournaments.value = await loadTournaments()
      } catch {
        tournaments.value = []
      }
      // Let the watcher above finish its "a whole new list arrived" pass
      // (which only sets up per-item watchers while `hydrated` is still
      // false) before allowing writes.
      await nextTick()
      hydrated.value = true
    }

    // Persisted by hand, not through pinia-plugin-persistedstate-2: that
    // plugin's $subscribe watches the *whole* store state with
    // `{ deep: true }` regardless of `includePaths` (Pinia's own
    // implementation, not something includePaths can narrow) — so every
    // match save was deep-traversing every loaded tournament just to persist
    // these two small fields. A shallow watch on the two refs themselves
    // never touches `tournaments` at all.
    watch([active, statsMigrated], ([a, s]) => {
      if (hydrated.value) saveMeta(a, s)
    })

    // Raw, not the reactive store arrays: the engine only reads teams and
    // players, and it reads them for every match it plays, so a proxy per read
    // was a large share of a big simulation's cost. See ./draft.ts.
    function getTeams() {
      return toRaw(useTeamsStore().teams)
    }

    function getPlayers() {
      return toRaw(usePlayersStore().players)
    }

    /**
     * The list every action reads. Outside an action it is `tournaments`
     * itself. Inside one it is a copy of the list in which the tournament being
     * changed is replaced by its draft -- a plain deep copy the engine can
     * mutate at full speed. When the outermost action returns, the draft's
     * differences are written back through the reactive object in one pass
     * (see `mutate` and ./draft.ts).
     */
    let workingList: Tournament[] | null = null
    const working = {
      get value(): Tournament[] {
        return workingList ?? tournaments.value
      },
      set value(list: Tournament[]) {
        if (workingList) workingList = list
        else tournaments.value = list
      },
    } as Ref<Tournament[]>

    /**
     * Run `fn` against a draft of tournament `id`, then commit the draft.
     * Nested calls (an action dispatching to another) share the outer draft.
     * A throw discards the draft, so a half-finished action leaves nothing
     * behind.
     */
    function mutate<T>(id: unknown, fn: () => T): T {
      if (workingList || typeof id !== "string") return fn()
      const list = tournaments.value
      const idx = list.findIndex((x) => x.id === id)
      if (idx < 0) return fn()

      const live = list[idx]
      const base = toRaw(live)
      const draft = clonePlain(base)
      const draftList = [...list]
      draftList[idx] = draft
      workingList = draftList

      let result: T
      let finalList: Tournament[]
      try {
        result = fn()
      } finally {
        // Read before clearing: an action may have replaced the list itself.
        finalList = workingList
        workingList = null
      }

      if (patchInto(live, base, draft)) {
        revisions.set(id, revision(id) + 1)
        if (hydrated.value) dirtyIds.add(id)
      }

      // An action that added or removed a tournament changed the list too.
      const nextList = finalList.map((x) => (x === draft ? live : x))
      if (nextList.length !== list.length || nextList.some((x, i) => toRaw(x) !== toRaw(list[i]))) {
        tournaments.value = nextList
      }
      return result
    }

    const withTournament = makeWithTournament(working)

    /**
     * Fill in match events for anything just played. Results are committed
     * from a dozen actions across every slice, so rather than teach each one
     * about players, every action is wrapped and the tournament it touched is
     * swept afterwards. The sweep skips matches that already have stats, so
     * the repeat cost is one pass over the match list.
     *
     * The claim step (reusing a report already rolled in the live window) is
     * cheap and stays on the main thread.
     *
     * Generating a report from scratch measures under a millisecond even for
     * a full squad — a single save's worth of that is cheaper than a worker
     * round trip (structured clone + postMessage + scheduling), so it runs
     * right here. A worker only pays for itself once a sweep turns up a
     * batch worth off-thread — "Simulate All" filling in a whole bracket's
     * worth of reports at once, say — which is the case this threshold
     * routes there instead.
     */
    const WORKER_WORTHWHILE_JOBS = 8

    /**
     * `${matchId}:${leg}` keys a worker is still rolling. A match stays without
     * stats until the reply lands, so without this every action in between
     * (any of them sweeps) re-sent the same hundreds of jobs.
     */
    const statsInFlight = new Set<string>()

    function ensureStatsFor(tournamentId: string) {
      mutate(tournamentId, () => sweepStats(tournamentId))
    }

    function sweepStats(tournamentId: string) {
      const t = working.value.find((x) => x.id === tournamentId)
      if (!t) return
      claimWatchedStats(t)
      const jobs = pendingStatsJobs(t, statsInFlight)
      if (!jobs.length) return

      const teams = getTeams()
      const players = getPlayers()

      if (jobs.length < WORKER_WORTHWHILE_JOBS) {
        applyStatsResults(t, computeStatsForJobs(jobs, teams, players))
        return
      }

      const keys = jobs.map((job) => `${job.matchId}:${job.leg}`)
      for (const key of keys) statsInFlight.add(key)
      generateStatsInWorker(jobs, teams, players).then((results) => {
        for (const key of keys) statsInFlight.delete(key)
        mutate(tournamentId, () => {
          const target = working.value.find((x) => x.id === tournamentId)
          if (target) applyStatsResults(target, results)
        })
      })
    }

    type ActionSlice = Record<string, (...args: never[]) => unknown>

    /** Slice functions that only read. */
    const QUERIES = new Set([
      "getById",
      "isTournamentFinished",
      "hasAnyResults",
      "isGroupsDone",
      "canStartPlayoff",
    ])

    /**
     * Every slice action takes the tournament id first, so the wrapper knows
     * what to sweep. Actions that take something else first (crud.create takes
     * a name) simply find no tournament and sweep nothing — which is correct,
     * since a tournament being created has no results yet.
     */
    function withStats<T extends ActionSlice>(slice: T): T {
      const wrapped: ActionSlice = {}
      for (const [name, action] of Object.entries(slice)) {
        // Queries are called from computeds on every render: they must read
        // the reactive object (so they are tracked) and must not sweep, which
        // walks every match and may write.
        if (QUERIES.has(name)) {
          wrapped[name] = action
          continue
        }
        wrapped[name] = (...args: never[]) =>
          trackUndo(name, args[0], () =>
            mutate(args[0], () => {
              const out = action(...args)
              if (typeof args[0] === "string") sweepStats(args[0])
              return out
            })
          )
      }
      return wrapped as T
    }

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
    const MANAGED_SIM_ACTIONS = new Set([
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

    // ─── Undo ──────────────────────────────────────────────────────
    /**
     * One step of undo, for simulations only: "Simulate all" sits one tap away
     * in the ⋯ menu, and before this the only way back from a mistaken tap was
     * resetting the whole tournament.
     *
     * Before a simulation commits, the tournament as it stood is kept here.
     * Any other change to that tournament — a typed result, a draw, a settings
     * edit — drops it, so an undo never rolls back something the user did by
     * hand after the simulation. Match reports arriving later from the stats
     * worker go through `mutate` directly, not through an action, and leave it
     * alone. Memory only: an undo does not survive a restart.
     */
    const UNDOABLE_ACTIONS = new Set([...MANAGED_SIM_ACTIONS, "simulateTournament"])
    const undoSnapshots = new Map<string, Tournament>()
    const undoReady = reactive(new Set<string>())

    function dropUndo(id: string) {
      undoSnapshots.delete(id)
      undoReady.delete(id)
    }

    /** Run a top-level action, keeping or dropping the undo step depending on what it was. */
    function trackUndo<T>(name: string, id: unknown, run: () => T): T {
      if (typeof id !== "string" || workingList) return run()
      const before = revision(id)
      const live = UNDOABLE_ACTIONS.has(name) ? tournaments.value.find((x) => x.id === id) : null
      const snapshot = live ? clonePlain(toRaw(live)) : null
      const out = run()
      if (revision(id) !== before) {
        if (snapshot) {
          undoSnapshots.set(id, snapshot)
          undoReady.add(id)
        } else {
          dropUndo(id)
        }
      }
      return out
    }

    function canUndo(id: string): boolean {
      return undoReady.has(id)
    }

    /** Put the tournament back as it was before its last simulation. False if there is none. */
    function undoLastSimulation(id: string): boolean {
      const snapshot = undoSnapshots.get(id)
      if (!snapshot) return false
      dropUndo(id)
      mutate(id, () => {
        const draft = working.value.find((x) => x.id === id) as Record<string, unknown> | undefined
        if (!draft) return
        for (const key of Object.keys(draft)) delete draft[key]
        Object.assign(draft, snapshot)
      })
      return true
    }

    function isManagerBlocked(tournamentId: unknown): boolean {
      if (typeof tournamentId !== "string") return false
      const t = working.value.find((x) => x.id === tournamentId)
      return !!t?.manager && hasPendingManagedFixture(t)
    }

    function withManagerGuard<T extends ActionSlice>(slice: T): T {
      const wrapped: ActionSlice = {}
      for (const [name, action] of Object.entries(slice)) {
        wrapped[name] = MANAGED_SIM_ACTIONS.has(name)
          ? (...args: never[]) => (isManagerBlocked(args[0]) ? undefined : action(...args))
          : action
      }
      return wrapped as T
    }

    const thirdPlace = useThirdPlaceActions(working, getTeams)
    // Renaming reaches every season and every link naming the competition;
    // those other records are written straight away, as nothing else would.
    const crud = useCrudActions(working, active, getTeams, (id) => {
      revisions.set(id, revision(id) + 1)
      if (hydrated.value) void saveNow(id)
    })
    const bracket = useBracketActions(working, getTeams, thirdPlace.simulateThirdPlace)
    const groups = useGroupActions(working, getTeams)
    const draw = useDrawActions(working, getTeams)
    const leagueActions = useLeagueActions(working, getTeams)
    const leaguePlayoff = useLeaguePlayoffActions(working, getTeams)
    const scoring = useScoringActions(working, getTeams)
    const calendar = useCalendarActions(working)
    const predictions = usePredictionActions(working)
    const links = useLinkActions(working)
    const manager = useManagerActions(working, getTeams, getPlayers)
    const phases = usePhasesActions(working, getTeams)

    if (import.meta.env.DEV) {
      assertNoSliceCollisions({
        crud,
        bracket,
        thirdPlace,
        groups,
        draw,
        leagueActions,
        leaguePlayoff,
        scoring,
        calendar,
        predictions,
        links,
        manager,
        phases,
      })
    }

    function createMultiTierLeagueTournament(
      name: string,
      tierDefs: Array<{ name: string; teamIds: string[] }>,
      legMode: LegMode = "single",
      promotionCount = 1,
      tiebreaker?: Tiebreaker,
      winPoints?: number,
      drawPoints?: number,
      lossPoints?: number,
      promotionPlayoffSize = 0
    ): string {
      const allTeams = getTeams()
      const season =
        tournaments.value
          .filter((t) => t.name === name)
          .reduce((max, t) => Math.max(max, t.season), 0) + 1
      const resolvedTiers = tierDefs.map((td) => ({
        name: td.name,
        teams: allTeams.filter((t) => td.teamIds.includes(t.id)),
      }))
      const newT = createMultiTierLeague(
        name,
        resolvedTiers,
        season,
        legMode,
        promotionCount,
        promotionPlayoffSize
      )
      if (tiebreaker) newT.tiebreaker = tiebreaker
      if (winPoints !== undefined) newT.winPoints = winPoints
      if (drawPoints !== undefined) newT.drawPoints = drawPoints
      if (lossPoints !== undefined) newT.lossPoints = lossPoints
      tournaments.value.push(newT)
      active.value = newT.id
      return newT.id
    }

    /**
     * Commit a score for any fixture, given only the entry that names it.
     *
     * Every container has its own setter, addressed by its own coordinates —
     * group index, matchday index, round index, leg. The fixture cards each
     * know which one they are and call it directly. The manager banner does
     * not: it is handed whichever fixture is next, in whatever container that
     * happens to be, so it needs the dispatch that has never had to exist
     * before.
     */
    function setFixtureResult(
      tournamentId: string,
      entry: MatchEntry,
      home: number,
      away: number,
      penHome?: number,
      penAway?: number
    ) {
      const t = working.value.find((x) => x.id === tournamentId)
      if (!t) return
      const src = entry.source
      const id = entry.match.id
      const isOwnFixture =
        !!t.manager && (entry.homeId === t.manager.teamId || entry.awayId === t.manager.teamId)

      // A custom tournament's fixtures live inside a phase, and the source
      // carries which one — the same container coordinates, one level deeper.
      if (src.phaseId) {
        const phaseId = src.phaseId
        const phase = t.phases?.find((p) => p.id === phaseId)
        if (!phase) return
        if (src.kind === "group") {
          const idx = phase.groups?.[src.groupIdx]?.matches.findIndex((m) => m.id === id) ?? -1
          if (idx >= 0)
            phases.setPhaseGroupResult(tournamentId, phaseId, src.groupIdx, idx, home, away)
        } else if (src.kind === "league") {
          const idx =
            phase.league?.matchdays[src.matchdayIdx]?.matches.findIndex((m) => m.id === id) ?? -1
          if (idx >= 0) {
            phases.setPhaseLeagueResult(tournamentId, phaseId, src.matchdayIdx, idx, home, away)
          }
        } else if (src.kind === "third-place") {
          if (src.leg === 2) {
            phases.setPhaseThirdPlaceLeg2Result(tournamentId, phaseId, home, away, penHome, penAway)
          } else {
            phases.setPhaseThirdPlaceResult(tournamentId, phaseId, home, away, penHome, penAway)
          }
        } else {
          const idx = phase.rounds?.[src.roundIdx]?.matches.findIndex((m) => m.id === id) ?? -1
          if (idx < 0) return
          if (src.leg === 2) {
            phases.setPhaseBracketLeg2Result(
              tournamentId,
              phaseId,
              src.roundIdx,
              idx,
              home,
              away,
              penHome,
              penAway
            )
          } else {
            phases.setPhaseBracketResult(
              tournamentId,
              phaseId,
              src.roundIdx,
              idx,
              home,
              away,
              penHome,
              penAway
            )
          }
        }
        if (isOwnFixture) syncManagerWeek(tournamentId, src)
        ensureStatsFor(tournamentId)
        return
      }

      if (src.kind === "group") {
        const idx = t.groups?.[src.groupIdx]?.matches.findIndex((m) => m.id === id) ?? -1
        if (idx >= 0) groups.setGroupResult(tournamentId, src.groupIdx, idx, home, away)
      } else if (src.kind === "league") {
        const league = src.tierIdx === undefined ? t.league : t.tiers?.[src.tierIdx]?.league
        const idx = league?.matchdays[src.matchdayIdx]?.matches.findIndex((m) => m.id === id) ?? -1
        if (idx < 0) return
        if (src.tierIdx === undefined) {
          leagueActions.setLeagueResult(tournamentId, src.matchdayIdx, idx, home, away)
        } else {
          leagueActions.setTierResult(tournamentId, src.tierIdx, src.matchdayIdx, idx, home, away)
        }
      } else if (src.kind === "third-place") {
        if (src.leg === 2) {
          thirdPlace.setThirdPlaceLeg2Result(tournamentId, home, away, penHome, penAway)
        } else {
          thirdPlace.setThirdPlaceResult(tournamentId, home, away, penHome, penAway)
        }
      } else {
        const idx = t.rounds[src.roundIdx]?.matches.findIndex((m) => m.id === id) ?? -1
        if (idx < 0) return
        if (src.leg === 2) {
          bracket.setLeg2Result(tournamentId, src.roundIdx, idx, home, away, penHome, penAway)
        } else {
          bracket.setResult(tournamentId, src.roundIdx, idx, home, away, penHome, penAway)
        }
      }

      if (isOwnFixture) syncManagerWeek(tournamentId, src)
      ensureStatsFor(tournamentId)
    }

    /** Whether the knockout stage has real teams in it yet, not just the
     *  empty placeholder rounds a group/league format is built with so the
     *  fixture picker can show round names before a ball is kicked. */
    function bracketIsSeeded(t: Tournament): boolean {
      if (isLeagueLike(t)) return !!getLeaguePlayoffData(t)?.started
      if (t.format === "group+bracket") return !!t.groupsDone
      // A custom tournament has no top-level bracket at all — its knockouts are
      // phases, settled by the phase slice. Saying "seeded" here would send the
      // manager auto-settle into an empty `t.rounds`.
      if (isCustomFormat(t)) return false
      return true
    }

    /**
     * After the manager plays his own fixture, whatever else shares its round
     * plays itself out too — every tier's same matchday, every group's same
     * week, the rest of the same knockout round. And once he has nothing left
     * to play in the stage he is in (season over, or his side eliminated),
     * that whole stage stops waiting on him.
     *
     * Deliberately stops at the stage boundary rather than seeding the next
     * one (group → bracket, league → playoff) itself: that seeding is a draw,
     * and the header's own Advance/Start Playoff buttons are what show it —
     * this would otherwise skip straight past that and simulate the very
     * thing the user was meant to watch happen. An already-seeded bracket has
     * no such ceremony left to skip, so playing the rest of *that* out is
     * fair game.
     */
    function syncManagerWeek(tournamentId: string, src: MatchEntry["source"]) {
      withTournament(tournamentId, (t) => {
        // Custom format: the same three cases, scoped to the phase the fixture
        // came from, and then the rest of whatever phases are already underway.
        // Never the next phase — advancing into it is the draw the user presses
        // the header button for, exactly as with group -> bracket below.
        // A multi-tier league's promotion play-off is a phase as well, and is
        // settled the same way: by the time it exists its division is done.
        if (src.phaseId) {
          const phaseId = src.phaseId
          if (src.kind === "group") {
            phases.simPhaseWeek(tournamentId, phaseId)
          } else if (src.kind === "league") {
            phases.simPhaseLeagueMatchday(tournamentId, phaseId, src.matchdayIdx)
          } else if (src.kind === "knockout") {
            phases.simPhaseRoundExceptManager(tournamentId, phaseId, src.roundIdx)
          }
          if (hasPendingManagedFixture(t) || crud.isTournamentFinished(tournamentId)) return
          phases.simAllActivePhases(tournamentId)
          return
        }

        if (src.kind === "group") {
          groups.simWeek(tournamentId)
        } else if (src.kind === "league") {
          if (src.tierIdx === undefined) {
            leagueActions.simLeagueMatchday(tournamentId, src.matchdayIdx)
          } else {
            t.tiers?.forEach((tier, ti) => {
              if (tier.league.matchdays[src.matchdayIdx]) {
                leagueActions.simTierMatchday(tournamentId, ti, src.matchdayIdx)
              }
            })
          }
        } else if (src.kind === "knockout") {
          // Not `bracket.simulateRound`: it plays out *everything* left in
          // the round, leg 2 of the manager's own tie included — which would
          // rob him of the second leg the instant the first one is saved.
          simulateRoundExceptManager(tournamentId, src.roundIdx)
        }

        if (hasPendingManagedFixture(t) || crud.isTournamentFinished(tournamentId)) return

        if (isLeagueLike(t)) {
          if (t.tiers?.length) leagueActions.simAllTiers(tournamentId)
          else leagueActions.simAllLeague(tournamentId)
        } else if (t.format === "group+bracket" && !t.groupsDone) {
          groups.simAllGroups(tournamentId)
        }

        if (hasPendingManagedFixture(t) || crud.isTournamentFinished(tournamentId)) return

        if (bracketIsSeeded(t)) bracket.simulateAll(tournamentId)
      })
    }

    /**
     * A knockout round, minus whichever tie is the manager's own — used
     * right after he plays one leg of it, so the other leg stays his to
     * play rather than being swept up with the rest of the round.
     */
    function simulateRoundExceptManager(tournamentId: string, roundIdx: number) {
      withTournament(tournamentId, (t) => {
        const teamId = t.manager?.teamId
        t.rounds[roundIdx]?.matches.forEach((match, mi) => {
          if (teamId && (match.homeId === teamId || match.awayId === teamId)) return
          bracket.simulateBracketMatch(tournamentId, roundIdx, mi)
        })
      })
    }

    /**
     * Once a knockout stage has just been seeded — from groups, or a league
     * playoff — whatever round is live plays itself out for everyone except
     * the manager, exactly like `syncManagerWeek` does after he plays his own
     * match. Nothing has been drawn *again* here, so unlike that seeding
     * itself this needs no ceremony of its own to preserve.
     *
     * Only a tournament that is actually being managed plays on by itself:
     * the auto-settle exists to hand the manager his next tie without making
     * him press simulate. With manager mode off, a knockout seeded but left
     * unsimulated is the user waiting on a draw ceremony — auto-playing the
     * draw here would rob them of every round before they saw it.
     */
    function settleAfterBracketSeed(tournamentId: string) {
      withTournament(tournamentId, (t) => {
        if (!t.manager) return
        if (hasPendingManagedFixture(t) || crud.isTournamentFinished(tournamentId)) return
        if (isCustomFormat(t)) phases.simAllActivePhases(tournamentId)
        else bracket.simulateAll(tournamentId)
      })
      ensureStatsFor(tournamentId)
    }

    const BRACKET_SEED_ACTIONS = new Set([
      "advanceToBracket",
      "advanceToBracketManual",
      "startLeaguePlayoffBracket",
      // Advancing into a custom phase is the same event: a stage has just been
      // drawn, so whatever it handed the manager plays itself out around them.
      "advancePhase",
      "advancePhaseManual",
    ])

    function withManagerBracketSettle<T extends ActionSlice>(slice: T): T {
      const wrapped: ActionSlice = {}
      for (const [name, action] of Object.entries(slice)) {
        wrapped[name] = BRACKET_SEED_ACTIONS.has(name)
          ? (...args: never[]) => {
              const out = action(...args)
              if (typeof args[0] === "string") settleAfterBracketSeed(args[0])
              return out
            }
          : action
      }
      return wrapped as T
    }

    /** One "Simulate All" plays out the whole structure, whatever it is. */
    function simulateTournament(tournamentId: string) {
      if (isManagerBlocked(tournamentId)) return
      withTournament(tournamentId, (t) => {
        if (isCustomFormat(t)) {
          phases.simulateCustomTournament(tournamentId)
          return
        }

        if (isLeagueLike(t)) {
          if (t.tiers?.length) {
            leagueActions.simAllTiers(tournamentId)
            // Finishing the divisions drew their promotion play-offs; play
            // those out too.
            for (const phase of t.phases ?? []) {
              if (phase.promotionTier !== undefined) {
                phases.simAllPhaseBracket(tournamentId, phase.id)
              }
            }
          } else {
            leagueActions.simAllLeague(tournamentId)
          }
          // Auto-seed the playoff bracket once the season is done (like
          // group -> bracket), then play it out.
          const data = getLeaguePlayoffData(t)
          if (data?.enabled && !data.started && canStartLeaguePlayoff(t)) {
            seedLeaguePlayoffBracket(t, getTeams(), data.seedMode)
          }
          if (t.rounds.length && getLeaguePlayoffData(t)?.started) {
            bracket.simulateAll(tournamentId)
          }
          return
        }

        if (t.format === "group+bracket") {
          groups.simAllGroups(tournamentId)
          // Only seed the bracket if it hasn't been seeded yet — re-seeding
          // would rebuild rounds and wipe knockout matches already played.
          if (!t.groupsDone) groups.advanceToBracket(tournamentId)
        }

        bracket.simulateAll(tournamentId)
      })
      ensureStatsFor(tournamentId)
    }

    /**
     * One-time upgrade pass: stamp every match already played before v2.2.0
     * so the sweep never invents events for history the user played under the
     * old engine. Runs after the persisted state has hydrated.
     */
    function migrateLegacyMatchStats() {
      if (statsMigrated.value) return
      // Isolated per tournament: one record with an unexpected shape (bad
      // data from an old build, a partial write) must not stop the rest of
      // the archive from being stamped, or the app from mounting at all —
      // see the try/catch around this call in main.ts.
      for (const { id } of tournaments.value) {
        try {
          // Through `mutate`, so a tournament that got stamped is marked unsaved.
          mutate(id, () => {
            const t = working.value.find((x) => x.id === id)
            if (t) markLegacyMatchStats(t)
          })
        } catch {}
      }
      statsMigrated.value = true
    }

    /**
     * The transfer window of a tournament with automatic transfers, run once
     * its new season exists. Players move in the players store, which persists
     * itself; the deals are kept on the new season for the transfers sheet.
     * The side the user manages is left alone: its squad is the user's to pick.
     */
    function runTransferWindow(newId: string | undefined) {
      const t = newId ? tournaments.value.find((x) => x.id === newId) : undefined
      if (!t?.autoTransfers) return newId
      const field = new Set(t.teamIds)
      const teams = getTeams()
        .filter((team) => field.has(team.id))
        .map((team) => ({ id: team.id, power: resolvePower(team) }))
      const locked = new Set(t.manager ? [t.manager.teamId] : [])
      const deals = planTransferWindow(teams, getPlayers(), Math.random, locked)
      if (!deals.length) return newId
      applyTransferDeals(usePlayersStore().players, deals)
      mutate(t.id, () => {
        const draft = working.value.find((x) => x.id === t.id)
        if (draft) draft.transfers = deals
      })
      return newId
    }

    const crudActions = withStats(crud)

    return {
      tournaments,
      active,
      statsMigrated,
      hydrate,
      saveNow,
      hasUnsaved,
      revision,
      ...crudActions,
      newSeason: (...args: Parameters<typeof crud.newSeason>) =>
        runTransferWindow(crudActions.newSeason(...args)),
      newMultiTierSeason: (...args: Parameters<typeof crud.newMultiTierSeason>) =>
        runTransferWindow(crudActions.newMultiTierSeason(...args)),
      ...withStats(withManagerGuard(bracket)),
      ...withStats(withManagerGuard(thirdPlace)),
      ...withStats(withManagerGuard(withManagerBracketSettle(groups))),
      ...withStats(draw),
      ...withStats(withManagerGuard(leagueActions)),
      ...withStats(withManagerBracketSettle(leaguePlayoff)),
      ...withStats(scoring),
      ...withStats(calendar),
      ...withStats(predictions),
      ...withStats(links),
      ...withStats(manager),
      ...withStats(withManagerGuard(withManagerBracketSettle(phases))),
      createMultiTierLeagueTournament,
      setFixtureResult: (...args: Parameters<typeof setFixtureResult>) =>
        trackUndo("setFixtureResult", args[0], () =>
          mutate(args[0], () => setFixtureResult(...args))
        ),
      simulateTournament: (tournamentId: string) =>
        trackUndo("simulateTournament", tournamentId, () =>
          mutate(tournamentId, () => simulateTournament(tournamentId))
        ),
      canUndo,
      undoLastSimulation,
      migrateLegacyMatchStats,
    }
  },
  {
    // Everything this store holds (`tournaments`, `active`, `statsMigrated`)
    // is persisted by hand — see `hydrate()` and the meta watcher above.
    // The plugin must stay fully opted out (not just narrowed via
    // includePaths): Pinia's own `$subscribe`, which the plugin relies on,
    // deep-watches the *entire* store state no matter what includePaths
    // says, which was the actual cost of every match save.
    persistedState: {
      persist: false,
    },
  }
)
