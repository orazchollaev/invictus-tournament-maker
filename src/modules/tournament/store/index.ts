// modules/tournament/store/index.ts
//
// Composition root. It wires the action slices to the library they work on and
// wraps them in what every action needs: a draft, an undo step, match reports
// and manager mode's rules. Nothing here should grow rules of its own -- those
// belong in a slice.
import { defineStore } from "pinia"
import { toRaw } from "vue"
import { applyTransferDeals, planTransferWindow, resolvePower } from "@/engine"
import { useTeamsStore } from "@/modules/teams/store"
import { usePlayersStore } from "@/modules/players/store"
import { BRACKET_SEED_ACTIONS, QUERIES, SIMULATION_ACTIONS } from "./actionNames"
import { useBracketActions } from "./bracket"
import { useCalendarActions } from "./calendar"
import { useCrudActions } from "./crud"
import { useDrawActions } from "./draw"
import { useFixtureActions } from "./fixtures"
import { useGroupActions } from "./groups"
import { assertNoSliceCollisions } from "./helpers"
import { useLeagueActions } from "./league"
import { useLeaguePlayoffActions } from "./leaguePlayoff"
import { useLibrary } from "./library"
import { useLinkActions } from "./links"
import { useManagedPlay } from "./managedPlay"
import { useManagerActions } from "./manager"
import { useMatchStats } from "./matchStats"
import { usePhasesActions } from "./phases"
import { usePredictionActions } from "./predictions"
import { useScoringActions } from "./scoring"
import { useSeasonActions } from "./seasons"
import { useThirdPlaceActions } from "./third-place"
import { useTransaction } from "./transaction"
import { useUndo } from "./undo"

type ActionSlice = Record<string, (...args: never[]) => unknown>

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
    const thirdPlace = useThirdPlaceActions(working, getTeams)
    // Renaming reaches every season and every link naming the competition;
    // those other records are written straight away, as nothing else would.
    const crud = useCrudActions(working, active, getTeams, library.touchAndSave)
    const seasons = useSeasonActions(working, active, getTeams)
    const bracket = useBracketActions(working, getTeams, thirdPlace.simulateThirdPlace)
    const groups = useGroupActions(working, getTeams)
    const draw = useDrawActions(working, getTeams)
    const league = useLeagueActions(working, getTeams)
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
        seasons,
        bracket,
        thirdPlace,
        groups,
        draw,
        league,
        leaguePlayoff,
        scoring,
        calendar,
        predictions,
        links,
        manager,
        phases,
      })
    }

    const play = { crud, bracket, groups, league, phases }
    const managed = useManagedPlay(working, play, stats.ensureStatsFor)
    const fixtures = useFixtureActions(
      working,
      getTeams,
      { ...play, thirdPlace },
      managed,
      stats.ensureStatsFor
    )

    // ─── Wrappers ────────────────────────────────────────────────────
    /** One user-level action: drafted, committed in one pass, and undoable if it simulates. */
    function run<T>(name: string, id: unknown, fn: () => T): T {
      const action = () => mutate(id, fn)
      // Inside another action, that one is the step to undo.
      return typeof id !== "string" || isOpen() ? action() : undo.trackUndo(name, id, action)
    }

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
          run(name, args[0], () => {
            const out = action(...args)
            if (typeof args[0] === "string") stats.sweepStats(args[0])
            return out
          })
      }
      return wrapped as T
    }

    function withManagerGuard<T extends ActionSlice>(slice: T): T {
      const wrapped: ActionSlice = {}
      for (const [name, action] of Object.entries(slice)) {
        wrapped[name] = SIMULATION_ACTIONS.has(name)
          ? (...args: never[]) => (managed.isManagerBlocked(args[0]) ? undefined : action(...args))
          : action
      }
      return wrapped as T
    }

    function withManagerBracketSettle<T extends ActionSlice>(slice: T): T {
      const wrapped: ActionSlice = {}
      for (const [name, action] of Object.entries(slice)) {
        wrapped[name] = BRACKET_SEED_ACTIONS.has(name)
          ? (...args: never[]) => {
              const out = action(...args)
              if (typeof args[0] === "string") managed.settleAfterBracketSeed(args[0])
              return out
            }
          : action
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

    const seasonActions = withStats(seasons)

    return {
      tournaments,
      active,
      statsMigrated,
      hydrate: library.hydrate,
      saveNow: library.saveNow,
      hasUnsaved: library.hasUnsaved,
      revision: library.revision,
      ...withStats(crud),
      newSeason: (...args: Parameters<typeof seasons.newSeason>) =>
        runTransferWindow(seasonActions.newSeason(...args)),
      newMultiTierSeason: (...args: Parameters<typeof seasons.newMultiTierSeason>) =>
        runTransferWindow(seasonActions.newMultiTierSeason(...args)),
      ...withStats(withManagerGuard(bracket)),
      ...withStats(withManagerGuard(thirdPlace)),
      ...withStats(withManagerGuard(withManagerBracketSettle(groups))),
      ...withStats(draw),
      ...withStats(withManagerGuard(league)),
      ...withStats(withManagerBracketSettle(leaguePlayoff)),
      ...withStats(scoring),
      ...withStats(calendar),
      ...withStats(predictions),
      ...withStats(links),
      ...withStats(manager),
      ...withStats(withManagerGuard(withManagerBracketSettle(phases))),
      setFixtureResult: (...args: Parameters<typeof fixtures.setFixtureResult>) =>
        run("setFixtureResult", args[0], () => fixtures.setFixtureResult(...args)),
      simulateTournament: (id: string) =>
        run("simulateTournament", id, () => fixtures.simulateTournament(id)),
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
