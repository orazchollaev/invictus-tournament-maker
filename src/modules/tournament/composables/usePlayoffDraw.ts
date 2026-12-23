import { computed, ref, type ComputedRef } from "vue"
import { useI18n } from "vue-i18n"
import {
  buildPlayoffPots,
  computeCrossDrawPlan,
  computeLeaguePlayoffPlan,
  getLeaguePlayoffData,
  getLeaguePlayoffQualifierIds,
} from "@/engine"
import { useEngineLabels } from "@/composables/useEngineLabels"
import { useSettingsStore } from "@/modules/settings/store"
import type { Team } from "@/modules/teams/types"
import type { Qualifier } from "@/modules/tournament/components/draw"
import { useTournamentStore } from "@/modules/tournament/store"
import type { Tournament } from "@/modules/tournament/types"
import {
  groupQualifiers,
  leagueQualifiers,
  type QualifiedPlace,
} from "@/modules/tournament/utils/playoffQualifiers"
import type { OpenCeremony } from "./useCeremony"

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"]
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

/**
 * Getting from the group stage or the league table into the knockout: by hand,
 * with a ceremony, or straight away, as the tournament's seeding says.
 */
export function usePlayoffDraw(
  tournament: ComputedRef<Tournament | undefined>,
  allTeams: ComputedRef<Team[]>,
  openCeremony: OpenCeremony
) {
  const store = useTournamentStore()
  const settings = useSettingsStore()
  const { t: trns } = useI18n()
  const { engineLabel } = useEngineLabels()

  /** Which stage's qualifiers are being drawn by hand, while that window is open. */
  const manualDraw = ref<"groups" | "league" | null>(null)

  const leaguePlayoffData = computed(() =>
    tournament.value ? getLeaguePlayoffData(tournament.value) : undefined
  )
  const canStartLeaguePlayoff = computed(
    () => !!tournament.value && store.canStartPlayoff(tournament.value.id)
  )

  function placeLabel({ rank, groupName, wildcard }: QualifiedPlace): string {
    if (!groupName) return trns("leaguePlayoff.qualifier", { rank })
    return `${engineLabel(groupName)} · ${wildcard ? trns("manualDraw.wildcard") : ordinal(rank)}`
  }

  const manualDrawQualifiers = computed<Qualifier[]>(() => {
    const t = tournament.value
    if (!t || !manualDraw.value) return []
    const places = manualDraw.value === "groups" ? groupQualifiers(t) : leagueQualifiers(t)
    return places.map((place) => ({
      teamId: place.teamId,
      label: placeLabel(place),
      teamName: allTeams.value.find((tm) => tm.id === place.teamId)?.name ?? place.teamId,
    }))
  })

  function onManualDrawConfirm(orderedIds: string[]) {
    const t = tournament.value
    if (t && manualDraw.value === "groups") store.advanceToBracketManual(t.id, orderedIds)
    else if (t) store.startLeaguePlayoffBracket(t.id, "manual", orderedIds)
    manualDraw.value = null
  }

  /** Out of the group stage and into the bracket. */
  function onAdvance() {
    const t = tournament.value
    if (!t) return
    const mode = t.playoffSeedMode ?? settings.newSeasonPlayoffSeedMode
    if (mode === "manual") {
      manualDraw.value = "groups"
      return
    }
    if (!settings.drawCeremony) {
      store.advanceToBracket(t.id)
      return
    }
    const pots = buildPlayoffPots(t, allTeams.value)
    const ids = new Set(pots.flatMap((p) => p.teamIds))
    const cross = mode === "cross" ? computeCrossDrawPlan(t, allTeams.value) : undefined
    openCeremony({
      action: "playoff",
      context: {
        kind: "playoff",
        teams: allTeams.value.filter((tm) => ids.has(tm.id)),
        drawMode: "seeded",
        drawRules: t.drawRules,
      },
      pots,
      plan: cross?.orderedIds.length ? cross : undefined,
      onComplete: (orderedIds) => store.advanceToBracketManual(t.id, orderedIds),
    })
  }

  /** Out of the league table and into its play-off. */
  function onStartLeaguePlayoff() {
    const t = tournament.value
    const data = leaguePlayoffData.value
    if (!t || !data || !canStartLeaguePlayoff.value) return
    if (data.seedMode === "manual") {
      manualDraw.value = "league"
      return
    }
    if (!settings.drawCeremony) {
      store.startLeaguePlayoffBracket(t.id, data.seedMode)
      return
    }
    const ids = getLeaguePlayoffQualifierIds(t)
    // Two pots split by table position (top seeds / rest) — same shape as a
    // seeded bracket draw. Locked & deterministic for "seeded" via the fixed plan.
    const half = Math.ceil(ids.length / 2)
    openCeremony({
      action: "leaguePlayoff",
      context: {
        kind: "playoff",
        teams: allTeams.value.filter((tm) => ids.includes(tm.id)),
        drawMode: data.seedMode,
        drawRules: t.drawRules,
      },
      pots: [
        { label: trns("leaguePlayoff.potTop"), teamIds: ids.slice(0, half) },
        { label: trns("leaguePlayoff.potRest"), teamIds: ids.slice(half) },
      ],
      plan: data.seedMode === "seeded" ? computeLeaguePlayoffPlan(t) : undefined,
      onComplete: (orderedIds) => store.startLeaguePlayoffBracket(t.id, "manual", orderedIds),
    })
  }

  return {
    leaguePlayoffData,
    canStartLeaguePlayoff,
    manualDraw,
    manualDrawQualifiers,
    onManualDrawConfirm,
    onAdvance,
    onStartLeaguePlayoff,
  }
}
