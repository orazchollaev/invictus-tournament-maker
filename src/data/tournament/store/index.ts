// data/tournament/store/index.ts
//
// Composition root. It wires the action slices to the library they work on and
// wraps them in what every action needs: a draft, an undo step, match reports
// and manager mode's rules. Nothing here should grow rules of its own -- those
// belong in a slice.
import { defineStore } from "pinia"
import { toRaw } from "vue"
import { applyTransferDeals, planTransferWindow, resolvePower } from "@/domain"
import { useTeamsStore } from "@/data/teams/store"
import { usePlayersStore } from "@/data/players/store"
import { useCalendarActions } from "./calendar"
import { useCreateActions } from "./create"
import { useCrudActions } from "./crud"
import { useDrawActions } from "./draw"
import { useFixtureActions } from "./fixtures"
import { useGroupActions } from "./groups"
import { assertNoSliceCollisions } from "./helpers"
import { useLeaguePlayoffActions } from "./leaguePlayoff"
import { useLibrary } from "./library"
import { useLinkActions } from "./links"
import { useManagedPlay } from "./managedPlay"
import { useManagerActions } from "./manager"
import { useMatchStats } from "./matchStats"
import { usePhasesActions } from "./phases"
import { usePlayActions } from "./play"
import { usePredictionActions } from "./predictions"
import { useScoringActions } from "./scoring"
import { useSeasonActions } from "./seasons"
import { useThirdPlaceActions } from "./third-place"
import { useTierActions } from "./tiers"
import { useTransaction } from "./transaction"
import { useUndo } from "./undo"

type ActionSlice = Record<string, (...args: never[]) => unknown>

/**
 * What sets an action apart from a plain change:
 *
 * - query: only reads. Called from computeds on every render, so it must read
 *   the reactive object and never sweep for match reports.
 * - simulation: plays matches. Undoable, and refused while the managed side
 *   still owes one of its own: there are a dozen ways into a bulk simulation,
 *   and a guard on each button would eventually miss one.
 * - draw: has just drawn a knockout stage, which then plays on around the
 *   managed side.
 */
type ActionKind = "query" | "simulation" | "draw"

export const useTournamentStore = defineStore(
  "tournament",
  () => {
    const library = useLibrary((id) => undo.dropUndo(id))
    const { tournaments, active, statsMigrated } = library
    const undo = useUndo(library)
    const { working, mutate, isOpen } = useTransaction(tournaments, library.touch)

    // Raw, not the reactive store arrays: the engine only reads teams and
    // players, and it reads them for every match it plays, so a proxy per read
    // was a large share of a big simulation's cost. See ./draft.ts.
    function getTeams() {
      return toRaw(useTeamsStore().teams)
    }

    function getPlayers() {
      return toRaw(usePlayersStore().players)
    }

    const stats = useMatchStats(working, mutate, getTeams, getPlayers)

    // ─── Slices ──────────────────────────────────────────────────────
    const play = usePlayActions(working, getTeams)
    const thirdPlace = useThirdPlaceActions(working)
    const create = useCreateActions(working, active, getTeams)
    const tiers = useTierActions(working, getTeams)
    // Renaming reaches every season and every link naming the competition;
    // those other records are written straight away, as nothing else would.
    const crud = useCrudActions(working, active, getTeams, library.touchAndSave)
    const seasons = useSeasonActions(working, active, getTeams)
    const groups = useGroupActions(working, getTeams)
    const draw = useDrawActions(working, getTeams)
    const leaguePlayoff = useLeaguePlayoffActions(working, getTeams)
    const scoring = useScoringActions(working, getTeams)
    const calendar = useCalendarActions(working)
    const predictions = usePredictionActions(working)
    const links = useLinkActions(working)
    const manager = useManagerActions(working, getTeams, getPlayers)
    const phases = usePhasesActions(working, getTeams, play)

    if (import.meta.env.DEV) {
      assertNoSliceCollisions({
        create,
        tiers,
        crud,
        seasons,
        play,
        thirdPlace,
        groups,
        draw,
        leaguePlayoff,
        scoring,
        calendar,
        predictions,
        links,
        manager,
        phases,
      })
    }

    const slices = { crud, play, groups, phases }
    const managed = useManagedPlay(working, slices, stats.ensureStatsFor)
    const fixtures = useFixtureActions(working, getTeams, slices, managed, stats.ensureStatsFor)

    // ─── Wrappers ────────────────────────────────────────────────────
    /** One user-level action: drafted, committed in one pass, and undoable if it simulates. */
    function run<T>(simulates: boolean, id: unknown, fn: () => T): T {
      const action = () => mutate(id, fn)
      // Inside another action, that one is the step to undo.
      return typeof id !== "string" || isOpen() ? action() : undo.trackUndo(simulates, id, action)
    }

    /**
     * A slice's functions as store actions. `kinds` names the ones that need
     * more than a plain change does; the compiler checks the names.
     *
     * Every slice action takes the tournament id first, so the wrapper knows
     * what to sweep. Actions that take something else first (create.create takes
     * a name) simply find no tournament and sweep nothing — which is correct,
     * since a tournament being created has no results yet.
     */
    function actions<T extends ActionSlice>(
      slice: T,
      kinds: Partial<Record<keyof T, ActionKind>> = {}
    ): T {
      const wrapped: ActionSlice = {}
      for (const [name, action] of Object.entries(slice)) {
        const kind = kinds[name]
        if (kind === "query") {
          wrapped[name] = action
          continue
        }
        const simulates = kind === "simulation"
        wrapped[name] = (...args: never[]) =>
          run(simulates, args[0], () => {
            const id: unknown = args[0]
            const out = simulates && managed.isManagerBlocked(id) ? undefined : action(...args)
            if (typeof id !== "string") return out
            if (kind === "draw") managed.settleAfterBracketSeed(id)
            stats.sweepStats(id)
            return out
          })
      }
      return wrapped as T
    }

    /** Put the tournament back as it was before its last simulation. False if there is none. */
    function undoLastSimulation(id: string): boolean {
      const snapshot = undo.takeUndo(id)
      if (!snapshot) return false
      mutate(id, () => {
        const draft = working.value.find((x) => x.id === id) as Record<string, unknown> | undefined
        if (!draft) return
        for (const key of Object.keys(draft)) delete draft[key]
        Object.assign(draft, snapshot)
      })
      return true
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

    const seasonActions = actions(seasons)

    return {
      tournaments,
      active,
      statsMigrated,
      hydrate: library.hydrate,
      saveNow: library.saveNow,
      hasUnsaved: library.hasUnsaved,
      revision: library.revision,
      ...actions(create),
      ...actions(tiers),
      ...actions(crud, { getById: "query", isTournamentFinished: "query" }),
      newSeason: (...args: Parameters<typeof seasons.newSeason>) =>
        runTransferWindow(seasonActions.newSeason(...args)),
      newMultiTierSeason: (...args: Parameters<typeof seasons.newMultiTierSeason>) =>
        runTransferWindow(seasonActions.newMultiTierSeason(...args)),
      ...actions(play, {
        simulateFixture: "simulation",
        simulateMatchday: "simulation",
        simulateStage: "simulation",
      }),
      ...actions(thirdPlace),
      ...actions(groups, { advanceToBracket: "draw", advanceToBracketManual: "draw" }),
      ...actions(draw, { hasAnyResults: "query" }),
      ...actions(leaguePlayoff, { startLeaguePlayoffBracket: "draw", canStartPlayoff: "query" }),
      ...actions(scoring),
      ...actions(calendar),
      ...actions(predictions),
      ...actions(links),
      ...actions(manager),
      ...actions(phases, {
        advancePhase: "draw",
        advancePhaseManual: "draw",
        simulateCustomTournament: "simulation",
      }),
      setManagedResult: (...args: Parameters<typeof fixtures.setManagedResult>) =>
        run(false, args[0], () => fixtures.setManagedResult(...args)),
      simulateTournament: (id: string) => run(true, id, () => fixtures.simulateTournament(id)),
      canUndo: undo.canUndo,
      undoLastSimulation,
      migrateLegacyMatchStats: () => stats.migrateLegacyMatchStats(statsMigrated),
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
