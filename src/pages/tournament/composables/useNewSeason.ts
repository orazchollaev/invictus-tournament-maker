import { computed, ref, type ComputedRef } from "vue"
import { useRouter } from "vue-router"
import {
  applyLinkedEntrants,
  computeSeasonMoves,
  customRelegatedIds,
  entryPhases,
  isCustomFormat,
  isSwiss,
  linkedEntrants,
  nextSeasonField,
  previousDrawOrder,
  randomSeed,
  type DrawMode,
} from "@/domain"
import { logEvent } from "@/shared/composables/useAnalytics"
import { useInterstitialAd } from "@/shared/composables/useInterstitialAd"
import { useSettingsStore } from "@/data/settings/store"
import type { Team } from "@/domain/types/team"
import { useTournamentStore } from "@/data/tournament/store"
import type { PlayoffSeedMode, Tournament } from "@/domain/types/tournament"
import { phaseCeremonyContext } from "@/features/draw/utils/ceremonyContext"
import type { OpenCeremony } from "@/features/draw/composables/useCeremony"

export type StartNewSeason = (
  seeded: boolean,
  orderedIds?: string[],
  isHaveThirdPlace?: boolean,
  playoffSeedMode?: PlayoffSeedMode,
  overrideTeamIds?: string[]
) => void

/**
 * The New season button: what it asks first depends on the format — who goes up
 * and down, who replaces the relegated, a draw by hand, a ceremony, or nothing.
 */
export function useNewSeason(
  tournament: ComputedRef<Tournament | undefined>,
  allTeams: ComputedRef<Team[]>,
  startNewSeason: StartNewSeason,
  startNewLeagueSeason: (teamIds: string[]) => void,
  openCeremony: OpenCeremony
) {
  const router = useRouter()
  const store = useTournamentStore()
  const settings = useSettingsStore()
  const { onTournamentCreated } = useInterstitialAd()

  const showManualSeason = ref(false)
  const showMultiTierModal = ref(false)
  /** Custom format: a league phase relegated someone, so ask who replaces them. */
  const showRelegationModal = ref(false)

  /**
   * The field a new season starts from, worked out once and handed to every
   * flow below: links applied, and for a custom tournament without the teams
   * that joined a later phase directly — that phase picks its own entrants
   * again when it starts.
   */
  const seasonFieldIds = computed(() =>
    tournament.value ? nextSeasonField(tournament.value, store.tournaments) : []
  )

  const seasonTeams = computed(() => {
    const ids = new Set(seasonFieldIds.value)
    return allTeams.value.filter((tm) => ids.has(tm.id))
  })

  /** Last season's order kept for the teams still in, newcomers from links after them. */
  function fitToField(order: string[]): string[] {
    const field = seasonFieldIds.value
    const kept = order.filter((id) => field.includes(id))
    return [...kept, ...field.filter((id) => !kept.includes(id))]
  }

  const groupSeedMode = (t: Tournament) =>
    t.format === "group+bracket"
      ? (t.playoffSeedMode ?? settings.newSeasonPlayoffSeedMode)
      : undefined

  function openNewSeason() {
    const t = tournament.value
    if (!t) return
    void logEvent("create_tournament", {
      format: t.format,
      teams: t.teamIds.length,
      season: t.season + 1,
    })
    void onTournamentCreated(0.75)

    if (isSwiss(t)) openSwissSeason(t)
    else if (isCustomFormat(t)) openCustomSeason(t)
    else if (t.format === "league") {
      if ((t.tiers?.length ?? 0) > 1) showMultiTierModal.value = true
      else startNewLeagueSeason(seasonFieldIds.value)
    } else openDrawnSeason(t)
  }

  /**
   * Swiss redraws its own opponent graph inside the store (fresh seed), so
   * there are no pots for the user to edit — but it still gets the reveal
   * ceremony when enabled, same as the create page's swiss flow.
   */
  function openSwissSeason(t: Tournament) {
    if (!settings.drawCeremony || !t.swiss) {
      startNewLeagueSeason(seasonFieldIds.value)
      return
    }
    openCeremony({
      action: "swissSeason",
      context: {
        kind: "swiss",
        teams: seasonTeams.value,
        drawMode: t.drawType === "random" ? "random" : "seeded",
        swiss: { ...t.swiss, seed: randomSeed() },
      },
      onComplete: () => startNewLeagueSeason(seasonFieldIds.value),
    })
  }

  /**
   * Custom: the store replays the graph the user drew, with every phase back
   * to pending. The entry phase's own seeding is the draw, exactly as at
   * creation.
   */
  function openCustomSeason(t: Tournament) {
    if (customRelegatedIds(t).length) {
      showRelegationModal.value = true
      return
    }
    // A league entry phase has nothing to reveal — everyone plays everyone.
    // A play-off entry draws its own pairing, which the season ceremony (with
    // its team editing) cannot hold fixed, so it seeds itself instead.
    const entryKind = entryPhases(t.phases ?? [], t.phaseEdges ?? [])[0]?.kind
    if (settings.drawCeremony && entryKind && entryKind !== "league" && entryKind !== "playoff") {
      openSeasonCeremony(t, "seeded")
    } else {
      startNewLeagueSeason(seasonFieldIds.value)
    }
  }

  /** Bracket and group+bracket: the draw method the tournament was made with. */
  function openDrawnSeason(t: Tournament) {
    const drawType =
      t.drawType ??
      (t.format === "group+bracket" ? settings.newSeasonGroupDrawType : settings.newSeasonDrawType)
    if (drawType !== "random" && drawType !== "seeded") {
      showManualSeason.value = true
      return
    }
    if (settings.drawCeremony) {
      openSeasonCeremony(t, drawType)
      return
    }
    startNewSeason(
      drawType === "seeded",
      undefined,
      t.hasThirdPlace ?? false,
      groupSeedMode(t),
      seasonFieldIds.value
    )
  }

  function openSeasonCeremony(t: Tournament, drawMode: DrawMode) {
    // Custom: the new season redraws the entry phase, so that phase's own shape
    // and seeding are what the ceremony reveals.
    const custom = isCustomFormat(t)
    const entry = custom ? entryPhases(t.phases ?? [], t.phaseEdges ?? [])[0] : undefined
    const isGroup = t.format === "group+bracket"
    const start = (order: string[]) =>
      startNewSeason(
        false,
        order,
        custom ? false : (t.hasThirdPlace ?? false),
        groupSeedMode(t),
        order
      )

    openCeremony({
      action: "season",
      context: entry
        ? phaseCeremonyContext(entry, seasonTeams.value, t.drawRules, drawMode)
        : {
            kind: isGroup ? "group" : "bracket",
            teams: seasonTeams.value,
            drawMode,
            groupCount: isGroup ? t.groups?.length : undefined,
            drawRules: t.drawRules,
          },
      onComplete: start,
      // Teams the links swapped in or out change the field, so the old order is
      // kept for whoever stays and the newcomers fill in after them.
      onUseOldDraw: () => start(fitToField(previousDrawOrder(t))),
    })
  }

  /**
   * Custom format with relegation: the entry phase redraws itself from the new
   * line-up. No ceremony here — its pots would be built from last season's
   * field, not the one the user just chose.
   */
  function onRelegationConfirm(teamIds: string[]) {
    showRelegationModal.value = false
    const t = tournament.value
    // The relegation picks replace the relegated; the links still bring theirs.
    const field = t?.links?.length
      ? applyLinkedEntrants(
          teamIds,
          t.linkedTeamIds,
          linkedEntrants(
            t.links,
            store.tournaments.filter((x) => x.name !== t.name)
          )
        )
      : teamIds
    startNewLeagueSeason(field)
  }

  function onMultiTierConfirm() {
    showMultiTierModal.value = false
    const t = tournament.value
    if (!t?.tiers) return
    const id = store.newMultiTierSeason(t.id, computeSeasonMoves(t).nextTierTeamIds)
    if (!id) return
    // A season that opened with a transfer window shows it straight away (see the detail page).
    const ranTransfers = !!store.tournaments.find((tr) => tr.id === id)?.transfers?.length
    router.push({ path: `/tournaments/${id}`, query: ranTransfers ? { transfers: "1" } : {} })
  }

  function onManualSeasonConfirm(orderedIds: string[]) {
    const t = tournament.value
    showManualSeason.value = false
    if (t) startNewSeason(false, orderedIds, t.hasThirdPlace ?? false, groupSeedMode(t))
  }

  /** The hand-drawn group sheet's shortcut: let the app draw after all. */
  function onQuickGroupDraw(seeded: boolean) {
    const t = tournament.value
    showManualSeason.value = false
    if (t) startNewSeason(seeded, undefined, t.hasThirdPlace ?? false, groupSeedMode(t))
  }

  return {
    seasonTeams,
    showManualSeason,
    showMultiTierModal,
    showRelegationModal,
    openNewSeason,
    onRelegationConfirm,
    onMultiTierConfirm,
    onManualSeasonConfirm,
    onQuickGroupDraw,
  }
}
