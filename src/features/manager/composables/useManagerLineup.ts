// The managed side's starting XI: who stands where, who may, and what is still
// missing before it can kick off.
import { computed, ref, watch } from "vue"
import {
  DEFAULT_FORMATION,
  FORMATIONS,
  computeFatigueByPlayer,
  isFatigueFactorEnabled,
  isInjuryFatigueImpactEnabled,
  playedMatches,
} from "@/domain"
import { useHaptic } from "@/shared/composables/useHaptic"
import type { PlayerPosition } from "@/domain/types/player"
import { usePlayersStore } from "@/data/players/store"
import { useTournamentStore } from "@/data/tournament/store"
import { managedUnavailability } from "@/domain/manager/managerFixtures"
import {
  assignLineupSlot,
  clearLineupPlayer,
  emptyLineupSlots,
  lineupPlayerIds,
} from "@/domain/manager/managerLineup"

export function useManagerLineup(getId: () => string) {
  const store = useTournamentStore()
  const playersStore = usePlayersStore()
  const { selection: hapticSelection, success: hapticSuccess } = useHaptic()

  const tournament = computed(() => store.tournaments.find((x) => x.id === getId()))
  const manager = computed(() => tournament.value?.manager)
  const formation = () => manager.value?.formation ?? DEFAULT_FORMATION

  // ─── Starting XI ─────────────────────────────────────────────────
  const squad = computed(() => playersStore.byTeam(manager.value?.teamId ?? ""))
  const playerById = computed(() => new Map(squad.value.map((p) => [p.id, p])))

  const POSITION_ORDER: PlayerPosition[] = ["GK", "DEF", "MID", "FWD"]

  const formationSlots = computed(() => FORMATIONS[formation()])

  /** One entry per formation slot — the pitch shows exactly this, nothing else. */
  const slots = computed(() => manager.value?.lineup ?? emptyLineupSlots(formation()))
  const lineupIds = computed(() => lineupPlayerIds(slots.value))

  /** Hurt or one match into a suspension — neither can be fielded right now. */
  const unavailable = computed(() =>
    tournament.value
      ? managedUnavailability(tournament.value)
      : { injured: new Set<string>(), suspended: new Set<string>() }
  )

  function unavailabilityOf(playerId: string): "injured" | "suspended" | null {
    if (unavailable.value.injured.has(playerId)) return "injured"
    if (unavailable.value.suspended.has(playerId)) return "suspended"
    return null
  }

  const unavailableSlotIndexes = computed(() => {
    const set = new Set<number>()
    slots.value.forEach((slot, index) => {
      if (slot.playerId && unavailabilityOf(slot.playerId)) set.add(index)
    })
    return set
  })

  // ─── Fatigue & morale ──────────────────────────────────────────────
  /** History read once per team, in `playedMatches` order, the shape every fatigue/morale call takes. */
  const managedHistory = computed(() => {
    if (!tournament.value) return []
    return playedMatches(tournament.value).map((e) => ({
      homeId: e.homeId,
      awayId: e.awayId,
      result: e.result,
    }))
  })

  /**
   * Whether there is any fatigue to show at all — either setting that reads it
   * (see domain/simulation/fatigue.ts) turns the underlying numbers on; a manager who only
   * cares about the injury-risk side of fatigue still gets to see who's tired,
   * exactly as the live match drawer and sub sheet already do (see
   * MatchScoreModal's `fatigueByTeam`).
   */
  const fatigueDisplayEnabled = computed(
    () => isFatigueFactorEnabled() || isInjuryFatigueImpactEnabled()
  )

  const fatigueByPlayer = computed(() => {
    if (!manager.value || !fatigueDisplayEnabled.value) return new Map<string, number>()
    return computeFatigueByPlayer(manager.value.teamId, managedHistory.value)
  })

  /** Raw 0-1 fatigue per formation slot, for the pitch's percentage badge. */
  const fatigueSlotValues = computed(() => {
    const map = new Map<number, number>()
    slots.value.forEach((slot, index) => {
      if (!slot.playerId) return
      const fatigue = fatigueByPlayer.value.get(slot.playerId)
      if (fatigue !== undefined) map.set(index, fatigue)
    })
    return map
  })

  /** A pick that becomes unavailable after the fact (a red card just rolled,
   * say) drops out of the lineup on its own rather than leaving a ghost slot
   * the "eleven picked" count still trusts. */
  watch(
    unavailable,
    ({ injured, suspended }) => {
      if (!manager.value) return
      let next = slots.value
      for (const id of [...injured, ...suspended]) next = clearLineupPlayer(next, id)
      if (next !== slots.value) store.setManagerLineup(getId(), next)
    },
    { immediate: true }
  )

  function filledCount(position: PlayerPosition): number {
    return slots.value.filter((s) => s.position === position && s.playerId).length
  }

  /** Fit players actually left to pick from, for one position — hurt or
   * suspended ones don't count. */
  function availableCount(position: PlayerPosition): number {
    return squad.value.filter((p) => p.position === position && !unavailabilityOf(p.id)).length
  }

  /** What a full XI needs from this position, capped by what the squad can
   * actually supply — a position the squad is short of is never "incomplete",
   * it is just short, and the match's own engine covers the gap. */
  function neededCount(position: PlayerPosition): number {
    return Math.min(formationSlots.value[position] ?? 0, availableCount(position))
  }

  /** How many more can still usefully be picked — zero once every position has
   * either filled its slots or the manager has run out of fit players in it. */
  const missingCount = computed(() =>
    POSITION_ORDER.reduce(
      (sum, position) => sum + Math.max(0, neededCount(position) - filledCount(position)),
      0
    )
  )
  const lineupReady = computed(() => missingCount.value === 0)

  watch(lineupReady, (ready, wasReady) => {
    if (ready && !wasReady) hapticSuccess()
  })

  // ─── Slot picker ───────────────────────────────────────────────────
  const activeSlotIndex = ref<number | null>(null)
  const activeSlot = computed(() =>
    activeSlotIndex.value !== null ? slots.value[activeSlotIndex.value] : null
  )

  /** Everyone fit to fill the active slot: not hurt/suspended, and not
   *  already standing in a different one. */
  const activeSlotCandidates = computed(() => {
    if (!activeSlot.value) return []
    const current = activeSlot.value.playerId
    return squad.value.filter(
      (p) => !unavailabilityOf(p.id) && (p.id === current || !lineupIds.value.has(p.id))
    )
  })

  function openSlot(index: number) {
    activeSlotIndex.value = index
  }

  function closeSlot() {
    activeSlotIndex.value = null
  }

  function assignSlot(playerId: string) {
    if (activeSlotIndex.value === null) return
    const next = assignLineupSlot(slots.value, activeSlotIndex.value, playerId)
    store.setManagerLineup(getId(), next)
    hapticSelection()
  }

  function clearSlot() {
    if (activeSlotIndex.value === null) return
    const next = assignLineupSlot(slots.value, activeSlotIndex.value, null)
    store.setManagerLineup(getId(), next)
    hapticSelection()
  }

  return {
    squad,
    playerById,
    slots,
    lineupIds,
    unavailableSlotIndexes,
    managedHistory,
    fatigueByPlayer,
    fatigueSlotValues,
    missingCount,
    lineupReady,
    activeSlot,
    activeSlotCandidates,
    openSlot,
    closeSlot,
    assignSlot,
    clearSlot,
  }
}
