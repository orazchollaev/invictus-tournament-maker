import { ref, computed, watch, toRaw, type ComputedRef } from "vue"
import { useRouter } from "vue-router"
import { useI18n } from "vue-i18n"
import { useEngineLabels } from "@/composables/useEngineLabels"
import { useTournamentStore } from "@/modules/tournament/store"
import { useSettingsStore } from "@/modules/settings/store"
import {
  isCustomFormat,
  entryPhases,
  entryPhaseDrawOrder,
  buildPots,
  buildPlayoffPots,
  phaseEntrantCount,
  phaseFieldIds,
  phaseSeedMode,
  playoffPhaseDraw,
  computeCrossDrawPlan,
  getLeaguePlayoffData,
  isSwiss,
  getLeaguePlayoffQualifierIds,
  computeLeaguePlayoffPlan,
  randomSeed,
  computeSeasonMoves,
  customRelegatedIds,
  nextSeasonField,
  applyLinkedEntrants,
  linkedEntrants,
  roundPairs,
} from "@/engine"
import type { CeremonyContext, DrawMode, DrawPlan, Pot } from "@/engine"
import type { PlayoffSeedMode, Round, Tournament } from "@/modules/tournament/types"
import type { Team } from "@/modules/teams/types"
import type { Qualifier } from "../components/draw"
import { logEvent } from "@/composables/useAnalytics"
import { showAlert } from "@/composables/useDialog"
import { drawRulesNotice } from "../store/helpers"
import { useInterstitialAd } from "@/composables/useInterstitialAd"

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"]
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

export function useTournamentCeremonies(
  tournament: ComputedRef<Tournament | undefined>,
  allTeams: ComputedRef<Team[]>,
  startNewSeason: (
    seeded: boolean,
    orderedIds?: string[],
    isHaveThirdPlace?: boolean,
    playoffSeedMode?: PlayoffSeedMode,
    overrideTeamIds?: string[]
  ) => void,
  startNewLeagueSeason: (teamIds: string[]) => void,
  isMultiTier: ComputedRef<boolean>
) {
  const router = useRouter()
  const store = useTournamentStore()
  const settings = useSettingsStore()
  const { t: trns } = useI18n()
  const { engineLabel } = useEngineLabels()
  const { onTournamentCreated } = useInterstitialAd()

  const showSeasonModal = ref(false)
  const showManualSeason = ref(false)
  const showMultiTierModal = ref(false)
  /** Custom format: a league phase relegated someone, so ask who replaces them. */
  const showRelegationModal = ref(false)
  const showPlayoffManualDraw = ref(false)
  const showLeaguePlayoffManualDraw = ref(false)
  const pendingOverrideTeamIds = ref<string[] | null>(null)

  const showCeremony = ref(false)
  const ceremonyContext = ref<CeremonyContext | null>(null)
  const ceremonyPots = ref<Pot[] | undefined>(undefined)
  const ceremonyFixedPlan = ref<DrawPlan | undefined>(undefined)
  const ceremonyAction = ref<
    "playoff" | "season" | "leaguePlayoff" | "swissSeason" | "phase" | "redraw" | null
  >(null)
  /** Which phase the running ceremony is drawing, for the "phase" action. */
  const ceremonyPhaseId = ref<string | null>(null)
  const ceremonySeasonOpts = ref<{
    thirdPlace: boolean
    playoffSeedMode?: PlayoffSeedMode
  }>()

  const leaguePlayoffData = computed(() =>
    tournament.value ? getLeaguePlayoffData(tournament.value) : undefined
  )
  const canStartLeaguePlayoffFlow = computed(() => {
    const t = tournament.value
    if (!t) return false
    return store.canStartPlayoff(t.id)
  })

  /**
   * The field a new season starts from, worked out once and handed to every
   * flow below: links applied, and for a custom tournament without the teams
   * that joined a later phase directly — that phase picks its own entrants
   * again when it starts.
   */
  const seasonFieldIds = computed(() =>
    tournament.value ? nextSeasonField(tournament.value, store.tournaments) : []
  )

  const tournamentTeams = computed(() => {
    const ids = new Set(seasonFieldIds.value)
    return allTeams.value.filter((tm) => ids.has(tm.id))
  })

  /** Last season's order kept for the teams still in, newcomers from links after them. */
  function fitToField(order: string[]): string[] {
    const field = seasonFieldIds.value
    const kept = order.filter((id) => field.includes(id))
    return [...kept, ...field.filter((id) => !kept.includes(id))]
  }

  const manualSeasonTeams = computed(() => {
    if (pendingOverrideTeamIds.value) {
      return allTeams.value.filter((t) => pendingOverrideTeamIds.value!.includes(t.id))
    }
    return tournamentTeams.value
  })

  const groupPlayoffQualifiers = computed<Qualifier[]>(() => {
    const t = tournament.value
    if (!t?.groups) return []
    const qpg = t.qualifiersPerGroup ?? 2
    const wcCount = t.wildcardCount ?? 0
    const result: Qualifier[] = []
    for (const group of t.groups) {
      for (let rank = 0; rank < qpg; rank++) {
        const standing = group.standings[rank]
        if (!standing) continue
        const team = allTeams.value.find((tm) => tm.id === standing.teamId)
        result.push({
          teamId: standing.teamId,
          label: `${engineLabel(group.name)} · ${ordinal(rank + 1)}`,
          teamName: team?.name ?? standing.teamId,
        })
      }
    }
    if (wcCount > 0) {
      const candidates = t.groups.flatMap((group) => {
        const s = group.standings[qpg]
        return s
          ? [{ teamId: s.teamId, groupName: group.name, pts: s.pts, gd: s.gd, gf: s.gf }]
          : []
      })
      candidates.sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf)
      for (let i = 0; i < wcCount && i < candidates.length; i++) {
        const team = allTeams.value.find((tm) => tm.id === candidates[i].teamId)
        result.push({
          teamId: candidates[i].teamId,
          label: `${candidates[i].groupName} · ${trns("manualDraw.wildcard")}`,
          teamName: team?.name ?? candidates[i].teamId,
        })
      }
    }
    return result
  })

  const leaguePlayoffQualifiers = computed<Qualifier[]>(() => {
    const t = tournament.value
    const data = leaguePlayoffData.value
    if (!t || !data) return []
    const league = t.tiers?.length ? t.tiers[0].league : t.league
    if (!league) return []
    return league.standings.slice(0, data.qualifierCount).map((s, i) => {
      const team = allTeams.value.find((tm) => tm.id === s.teamId)
      return {
        teamId: s.teamId,
        label: trns("leaguePlayoff.qualifier", { rank: i + 1 }),
        teamName: team?.name ?? s.teamId,
      }
    })
  })

  async function openNewSeason() {
    const t = tournament.value
    if (!t) return
    void logEvent("create_tournament", {
      format: t.format,
      teams: t.teamIds.length,
      season: t.season + 1,
    })
    void onTournamentCreated(0.75)

    // Swiss redraws its own opponent graph inside the store (fresh seed), so
    // there are no pots for the user to edit — but it still gets the reveal
    // ceremony when enabled, same as CreateTournamentPage's swiss flow.
    if (isSwiss(t)) {
      if (settings.drawCeremony) {
        openSwissSeasonCeremony(t)
      } else {
        startNewLeagueSeason(seasonFieldIds.value)
      }
      return
    }

    // Custom: the store replays the graph the user drew, with every phase back
    // to pending. There is no single bracket to draw, so no ceremony to run —
    // the entry phase's own seeding is the draw, exactly as at creation.
    if (isCustomFormat(t)) {
      if (customRelegatedIds(t).length) {
        showRelegationModal.value = true
        return
      }
      // A league entry phase has nothing to reveal — everyone plays everyone.
      // A play-off entry draws its own pairing, which the season ceremony (with
      // its team editing) cannot hold fixed, so it seeds itself instead.
      const entryKind = entryPhases(t.phases ?? [], t.phaseEdges ?? [])[0]?.kind
      if (settings.drawCeremony && entryKind && entryKind !== "league" && entryKind !== "playoff") {
        openSeasonCeremony("seeded", false)
      } else {
        startNewLeagueSeason(seasonFieldIds.value)
      }
      return
    }

    // Multi-tier league new season
    if (t.format === "league" && isMultiTier.value) {
      showMultiTierModal.value = true
      return
    }

    // Single-tier league
    if (t.format === "league") {
      startNewLeagueSeason(seasonFieldIds.value)
      return
    }

    // Bracket / group+bracket: go straight to ceremony (team mgmt + old-draw inside)
    const isGroup = t.format === "group+bracket"
    const drawType =
      t.drawType ?? (isGroup ? settings.newSeasonGroupDrawType : settings.newSeasonDrawType)
    const playoffSeedMode = isGroup
      ? (t.playoffSeedMode ?? settings.newSeasonPlayoffSeedMode)
      : undefined
    const thirdPlace = t.hasThirdPlace ?? false

    if ((drawType === "random" || drawType === "seeded") && settings.drawCeremony) {
      openSeasonCeremony(drawType, thirdPlace, playoffSeedMode)
    } else if (drawType === "random") {
      startNewSeason(false, undefined, thirdPlace, playoffSeedMode, seasonFieldIds.value)
    } else if (drawType === "seeded") {
      startNewSeason(true, undefined, thirdPlace, playoffSeedMode, seasonFieldIds.value)
    } else {
      pendingOverrideTeamIds.value = null
      showManualSeason.value = true
      showSeasonModal.value = true
    }
  }

  function openSeasonCeremony(
    drawMode: DrawMode,
    thirdPlace: boolean,
    playoffSeedMode?: PlayoffSeedMode
  ) {
    const t = tournament.value
    if (!t) return
    // Custom: the new season redraws the entry phase, so that phase's own shape
    // and seeding are what the ceremony reveals.
    const entry = isCustomFormat(t) ? entryPhases(t.phases ?? [], t.phaseEdges ?? [])[0] : undefined
    const entryCfg = entry?.config
    ceremonyContext.value = entry
      ? {
          kind: entry.kind === "group" ? "group" : entry.kind === "swiss" ? "swiss" : "bracket",
          teams: tournamentTeams.value,
          drawMode: phaseSeedMode(entry) ?? drawMode,
          groupCount: entryCfg?.kind === "group" ? entryCfg.group.groupCount : undefined,
          drawRules: t.drawRules,
          swiss:
            entryCfg?.kind === "swiss"
              ? {
                  opponentCount: entryCfg.swiss.opponentCount,
                  potCount: entryCfg.swiss.potCount,
                  balanceHomeAway: entryCfg.swiss.balanceHomeAway,
                  seed: entryCfg.swiss.seed,
                }
              : undefined,
        }
      : {
          kind: t.format === "group+bracket" ? "group" : "bracket",
          teams: tournamentTeams.value,
          drawMode,
          groupCount: t.format === "group+bracket" ? t.groups?.length : undefined,
          drawRules: t.drawRules,
        }
    ceremonyPots.value = undefined
    ceremonyFixedPlan.value = undefined
    ceremonySeasonOpts.value = { thirdPlace, playoffSeedMode }
    ceremonyAction.value = "season"
    showCeremony.value = true
    void logEvent("draw_ceremony_viewed", { action: "season", kind: ceremonyContext.value?.kind })
  }

  function openSwissSeasonCeremony(t: Tournament) {
    if (!t.swiss) {
      startNewLeagueSeason(seasonFieldIds.value)
      return
    }
    ceremonyContext.value = {
      kind: "swiss",
      teams: tournamentTeams.value,
      drawMode: (t.drawType === "random" ? "random" : "seeded") as DrawMode,
      swiss: {
        ...t.swiss,
        seed: randomSeed(),
      },
    }
    ceremonyPots.value = undefined
    ceremonyFixedPlan.value = undefined
    ceremonySeasonOpts.value = undefined
    ceremonyAction.value = "swissSeason"
    showCeremony.value = true
    void logEvent("draw_ceremony_viewed", { action: "swissSeason", kind: "swiss" })
  }

  function onCeremonyUseOldDraw() {
    showCeremony.value = false
    const t = tournament.value
    if (!t) return
    const opts = ceremonySeasonOpts.value
    // Custom: reproducing the draw means reproducing the entry phase's own
    // layout, not just the team list — see entryPhaseDrawOrder.
    // Teams the links swapped in or out change the field, so the old order is
    // kept for whoever stays and the newcomers fill in after them.
    const order = fitToField(isCustomFormat(t) ? entryPhaseDrawOrder(t) : [...t.teamIds])
    startNewSeason(false, order, opts?.thirdPlace ?? false, opts?.playoffSeedMode, order)
    ceremonyAction.value = null
  }

  function openPlayoffCeremony() {
    const t = tournament.value
    if (!t) return
    const pots = buildPlayoffPots(t, allTeams.value)
    const qIds = new Set(pots.flatMap((p) => p.teamIds))
    ceremonyContext.value = {
      kind: "playoff",
      teams: allTeams.value.filter((tm) => qIds.has(tm.id)),
      drawMode: "seeded",
      drawRules: t.drawRules,
    }
    ceremonyPots.value = pots

    const mode = t.playoffSeedMode ?? settings.newSeasonPlayoffSeedMode
    let fixedPlan: DrawPlan | undefined
    if (mode === "cross") {
      const plan = computeCrossDrawPlan(t, allTeams.value)
      if (plan.orderedIds.length) fixedPlan = plan
    }
    ceremonyFixedPlan.value = fixedPlan

    ceremonySeasonOpts.value = undefined
    ceremonyAction.value = "playoff"
    showCeremony.value = true
    void logEvent("draw_ceremony_viewed", { action: "playoff", kind: "playoff" })
  }

  function onCeremonyComplete(orderedIds: string[]) {
    showCeremony.value = false
    const t = tournament.value
    if (!t) return
    if (ceremonyAction.value === "phase") {
      const phaseId = ceremonyPhaseId.value
      // Swiss reveals its draw but does not derive the fixture from the reveal
      // order — the config's seed already fixed it, so seeding normally is what
      // keeps the animation and the stored fixture in agreement.
      const phase = t.phases?.find((p) => p.id === phaseId)
      if (phaseId) {
        if (phase?.kind === "swiss") store.advancePhase(t.id, phaseId)
        else store.advancePhaseManual(t.id, phaseId, orderedIds)
      }
      ceremonyPhaseId.value = null
    } else if (ceremonyAction.value === "playoff") {
      store.advanceToBracketManual(t.id, orderedIds)
    } else if (ceremonyAction.value === "swissSeason") {
      startNewLeagueSeason(seasonFieldIds.value)
    } else if (ceremonyAction.value === "leaguePlayoff") {
      store.startLeaguePlayoffBracket(t.id, "manual", orderedIds)
    } else if (ceremonyAction.value === "season") {
      const opts = ceremonySeasonOpts.value
      startNewSeason(
        false,
        orderedIds,
        opts?.thirdPlace ?? false,
        opts?.playoffSeedMode,
        orderedIds
      )
    }
    ceremonyAction.value = null
  }

  /**
   * Custom format with relegation: the entry phase redraws itself from the new
   * line-up. No ceremony here — its pots would be built from last season's
   * field, not the one the user just chose.
   */
  function handleRelegationSeasonConfirm(teamIds: string[]) {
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

  /**
   * Drawing each round: the engine draws the next round the moment the last
   * tie of the one before is settled. With the ceremony on, that draw is
   * revealed the way every other draw is — the pairing is already stored, so
   * the reveal replays it and closing it changes nothing. A bulk simulation
   * that draws several rounds at once has nothing to stop for, so only a
   * single fresh round, still unplayed, is revealed.
   */
  function drawnRounds(t: Tournament): Map<string, Round> {
    const out = new Map<string, Round>()
    const add = (key: string, rounds?: Round[]) =>
      rounds?.forEach((r, i) => {
        if (r.drawn) out.set(`${key}:${i}`, r)
      })
    add("t", t.rounds)
    for (const p of t.phases ?? []) add(p.id, p.rounds)
    return out
  }

  // An automatic draw that could not meet the draw rules went ahead without
  // them (engine/drawRules.ts); say so once, on the tournament it happened to.
  watch(
    [drawRulesNotice, () => tournament.value?.id],
    ([id, current]) => {
      if (!id || id !== current) return
      drawRulesNotice.value = null
      void showAlert(trns("drawRules.impossible"))
    },
    { immediate: true }
  )

  let seenTournament: string | null = null
  let seenDrawn = new Set<string>()
  watch(
    () => (tournament.value ? [tournament.value.id, store.revision(tournament.value.id)] : null),
    () => {
      const t = tournament.value ? toRaw(tournament.value) : undefined
      if (!t) return
      const drawn = drawnRounds(t)
      const fresh = [...drawn.keys()].filter((k) => !seenDrawn.has(k))
      const same = seenTournament === t.id
      seenTournament = t.id
      seenDrawn = new Set(drawn.keys())
      if (!same || fresh.length !== 1 || !settings.drawCeremony || showCeremony.value) return
      const round = drawn.get(fresh[0])!
      if (round.matches.length < 2 || round.matches.some((m) => m.result)) return
      openRedrawCeremony(round)
    },
    { immediate: true }
  )

  function openRedrawCeremony(round: Round) {
    const pairs = roundPairs(round)
    const ids = pairs.flat()
    ceremonyContext.value = {
      kind: "playoff",
      teams: allTeams.value.filter((tm) => ids.includes(tm.id)),
      drawMode: "random",
    }
    ceremonyPots.value = [{ label: engineLabel(round.name), teamIds: ids }]
    ceremonyFixedPlan.value = {
      orderedIds: ids,
      sequence: pairs.flatMap(([home, away], i) => [
        { teamId: home, potIdx: 0, targetLabel: `Match ${i + 1}` },
        { teamId: away, potIdx: 0, targetLabel: `Match ${i + 1}` },
      ]),
    }
    ceremonySeasonOpts.value = undefined
    ceremonyAction.value = "redraw"
    showCeremony.value = true
    void logEvent("draw_ceremony_viewed", { action: "redraw", kind: "playoff" })
  }

  function handleMultiTierSeasonConfirm() {
    showMultiTierModal.value = false
    const t = tournament.value
    if (!t?.tiers) return
    const { nextTierTeamIds: newTierTeamIds } = computeSeasonMoves(t)
    const id = store.newMultiTierSeason(t.id, newTierTeamIds)
    if (!id) return
    // A season that opened with a transfer window shows it straight away (see the detail page).
    const ranTransfers = !!store.tournaments.find((tr) => tr.id === id)?.transfers?.length
    router.push({ path: `/tournaments/${id}`, query: ranTransfers ? { transfers: "1" } : {} })
  }

  function onStartLeaguePlayoff() {
    const t = tournament.value
    const data = leaguePlayoffData.value
    if (!t || !data || !canStartLeaguePlayoffFlow.value) return
    if (data.seedMode === "manual") {
      showLeaguePlayoffManualDraw.value = true
      return
    }
    if (settings.drawCeremony) {
      openLeaguePlayoffCeremony(data.seedMode)
      return
    }
    store.startLeaguePlayoffBracket(t.id, data.seedMode)
  }

  function openLeaguePlayoffCeremony(mode: "seeded" | "random") {
    const t = tournament.value
    if (!t) return
    const qIds = getLeaguePlayoffQualifierIds(t)
    // Two pots split by table position (top seeds / rest) — same shape as a
    // seeded bracket draw. Locked & deterministic for "seeded" via the fixed plan.
    const half = Math.ceil(qIds.length / 2)
    ceremonyPots.value = [
      { label: trns("leaguePlayoff.potTop"), teamIds: qIds.slice(0, half) },
      { label: trns("leaguePlayoff.potRest"), teamIds: qIds.slice(half) },
    ]
    ceremonyContext.value = {
      kind: "playoff",
      teams: allTeams.value.filter((tm) => qIds.includes(tm.id)),
      drawMode: mode,
      drawRules: t.drawRules,
    }
    ceremonyFixedPlan.value = mode === "seeded" ? computeLeaguePlayoffPlan(t) : undefined
    ceremonySeasonOpts.value = undefined
    ceremonyAction.value = "leaguePlayoff"
    showCeremony.value = true
    void logEvent("draw_ceremony_viewed", { action: "leaguePlayoff", kind: "playoff" })
  }

  function handleLeaguePlayoffManualConfirm(orderedIds: string[]) {
    const t = tournament.value
    if (!t) return
    store.startLeaguePlayoffBracket(t.id, "manual", orderedIds)
    showLeaguePlayoffManualDraw.value = false
  }

  function handleManualSeasonConfirm(orderedIds: string[]) {
    const playoffSeedMode =
      tournament.value?.format === "group+bracket" ? settings.newSeasonPlayoffSeedMode : undefined
    startNewSeason(
      false,
      orderedIds,
      tournament.value?.hasThirdPlace ?? false,
      playoffSeedMode,
      pendingOverrideTeamIds.value ?? undefined
    )
    pendingOverrideTeamIds.value = null
    showSeasonModal.value = false
    showManualSeason.value = false
  }

  function closeSeasonModal() {
    pendingOverrideTeamIds.value = null
    showSeasonModal.value = false
    showManualSeason.value = false
  }

  function handleQuickGroupDraw(seeded: boolean) {
    const t = tournament.value
    if (!t) return
    const playoffSeedMode = settings.newSeasonPlayoffSeedMode
    startNewSeason(seeded, undefined, t.hasThirdPlace ?? false, playoffSeedMode)
    showSeasonModal.value = false
    showManualSeason.value = false
  }

  /**
   * Starting a custom phase is a draw like any other, so it gets the same
   * ceremony the fixed formats do — the whole point of a group stage or a
   * knockout is watching who lands where.
   *
   * A league table has nothing to reveal (everyone plays everyone), so it is
   * seeded straight away; swiss does, and uses its own reveal.
   */
  /**
   * The group phase feeding a knockout, when a single played group phase is all
   * that feeds it. Anything more mixed has no one finishing table to seed from.
   */
  function knockoutGroupSource(t: Tournament, phaseId: string) {
    const incoming = (t.phaseEdges ?? []).filter((e) => e.toPhaseId === phaseId)
    if (incoming.length !== 1) return undefined
    const source = t.phases?.find((p) => p.id === incoming[0].fromPhaseId)
    if (source?.kind !== "group" || !source.groups?.length) return undefined
    return source
  }

  function openPhaseCeremony(phaseId: string): boolean {
    const t = tournament.value
    if (!t) return false
    const phase = t.phases?.find((p) => p.id === phaseId)
    if (!phase || phase.kind === "league") return false

    // The qualifiers plus anyone joining the phase directly, in seeding order.
    const fieldIds = phaseFieldIds(t, phaseId, allTeams.value)
    const ids = new Set(fieldIds)
    const teams = allTeams.value.filter((tm) => ids.has(tm.id))
    if (teams.length < 2) return false

    const cfg = phase.config
    const drawMode: DrawMode = phaseSeedMode(phase) ?? "seeded"

    const ctx: CeremonyContext = {
      kind: phase.kind === "group" ? "group" : phase.kind === "swiss" ? "swiss" : "bracket",
      teams,
      drawMode,
      groupCount: cfg.kind === "group" ? cfg.group.groupCount : undefined,
      drawRules: t.drawRules,
      swiss:
        cfg.kind === "swiss"
          ? {
              opponentCount: cfg.swiss.opponentCount,
              potCount: cfg.swiss.potCount,
              balanceHomeAway: cfg.swiss.balanceHomeAway,
              seed: cfg.swiss.seed,
            }
          : undefined,
    }

    ceremonyContext.value = ctx
    // A knockout drawn out of a group stage seeds by where each side finished,
    // not by power — "Group Winners" and "Runners-up" are the pots the user
    // expects to see, and buildPlayoffPots already builds exactly those from a
    // set of groups. Handing it a view of the source phase is all that takes.
    //
    // Direct entrants are in no group, so with any of them the pots fall back
    // to the ordinary power split.
    const groupSource =
      phase.kind === "knockout" && drawMode === "seeded" && !phaseEntrantCount(phase)
        ? knockoutGroupSource(t, phaseId)
        : undefined
    // A play-off pairs without byes, which the ceremony's own bracket draw
    // cannot do, so the phase works out its pairing and the ceremony reveals it.
    const playoffDraw =
      phase.kind === "playoff" ? playoffPhaseDraw(phase, fieldIds, allTeams.value) : undefined
    ceremonyPots.value = playoffDraw
      ? playoffDraw.pots
      : groupSource
        ? buildPlayoffPots(
            {
              ...t,
              groups: groupSource.groups,
              qualifiersPerGroup:
                groupSource.config.kind === "group"
                  ? groupSource.config.group.qualifiersPerGroup
                  : undefined,
              wildcardCount:
                groupSource.config.kind === "group" ? groupSource.config.group.wildcardCount : 0,
            },
            allTeams.value
          )
        : buildPots(ctx)
    ceremonyFixedPlan.value = playoffDraw?.plan
    ceremonySeasonOpts.value = undefined
    ceremonyPhaseId.value = phaseId
    ceremonyAction.value = "phase"
    showCeremony.value = true
    void logEvent("draw_ceremony_viewed", { action: "phase", kind: ctx.kind })
    return true
  }

  /** The phase whose direct entrants are being picked, while the picker is open. */
  const entrantsPhaseId = ref<string | null>(null)

  function startPhase(phaseId: string) {
    const t = tournament.value
    if (!t) return
    if (settings.drawCeremony && openPhaseCeremony(phaseId)) return
    store.advancePhase(t.id, phaseId)
  }

  /**
   * The header's Advance button for a custom tournament. A phase that takes
   * teams directly asks who they are first — every time, even with last
   * season's pick on hand, since that pick is only the suggestion it opens with.
   */
  function onAdvancePhase(phaseId: string) {
    const phase = tournament.value?.phases?.find((p) => p.id === phaseId)
    if (phase && phaseEntrantCount(phase) > 0) {
      entrantsPhaseId.value = phaseId
      return
    }
    startPhase(phaseId)
  }

  function onEntrantsConfirm(teamIds: string[]) {
    const t = tournament.value
    const phaseId = entrantsPhaseId.value
    entrantsPhaseId.value = null
    if (!t || !phaseId) return
    if (store.setPhaseEntrants(t.id, phaseId, teamIds)) startPhase(phaseId)
  }

  function onAdvance() {
    const t = tournament.value
    if (!t) return
    const mode = t.playoffSeedMode ?? settings.newSeasonPlayoffSeedMode
    if (mode === "manual") {
      showPlayoffManualDraw.value = true
    } else if (settings.drawCeremony) {
      openPlayoffCeremony()
    } else {
      store.advanceToBracket(t.id)
    }
  }

  function handlePlayoffManualConfirm(orderedIds: string[]) {
    if (!tournament.value) return
    store.advanceToBracketManual(tournament.value.id, orderedIds)
    showPlayoffManualDraw.value = false
  }

  return {
    showSeasonModal,
    showManualSeason,
    showMultiTierModal,
    showRelegationModal,
    handleRelegationSeasonConfirm,
    showPlayoffManualDraw,
    showLeaguePlayoffManualDraw,
    showCeremony,
    ceremonyContext,
    ceremonyPots,
    ceremonyFixedPlan,
    ceremonyAction,
    canStartLeaguePlayoffFlow,
    leaguePlayoffData,
    manualSeasonTeams,
    groupPlayoffQualifiers,
    leaguePlayoffQualifiers,
    openNewSeason,
    onCeremonyUseOldDraw,
    onCeremonyComplete,
    handleMultiTierSeasonConfirm,
    onStartLeaguePlayoff,
    handleLeaguePlayoffManualConfirm,
    handleManualSeasonConfirm,
    closeSeasonModal,
    handleQuickGroupDraw,
    onAdvance,
    onAdvancePhase,
    entrantsPhaseId,
    onEntrantsConfirm,
    handlePlayoffManualConfirm,
  }
}
