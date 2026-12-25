import { toRaw, watch, type ComputedRef, type Ref } from "vue"
import { useI18n } from "vue-i18n"
import { showAlert } from "@/shared/composables/useDialog"
import { useEngineLabels } from "@/shared/composables/useEngineLabels"
import { useSettingsStore } from "@/data/settings/store"
import type { Team } from "@/domain/types/team"
import { useTournamentStore } from "@/data/tournament/store"
import { drawRulesNotice } from "@/data/tournament/store/helpers"
import type { Round, Tournament } from "@/domain/types/tournament"
import { redrawCeremony } from "@/features/draw/utils/ceremonyContext"
import type { Ceremony, OpenCeremony } from "@/features/draw/composables/useCeremony"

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

/**
 * What the engine drew on its own while the page was open, told to the user.
 *
 * Drawing each round: the engine draws the next round the moment the last
 * tie of the one before is settled. With the ceremony on, that draw is
 * revealed the way every other draw is — the pairing is already stored, so
 * the reveal replays it and closing it changes nothing. A bulk simulation
 * that draws several rounds at once has nothing to stop for, so only a
 * single fresh round, still unplayed, is revealed.
 */
export function useRedrawReveal(
  tournament: ComputedRef<Tournament | undefined>,
  allTeams: ComputedRef<Team[]>,
  ceremony: Ref<Ceremony | null>,
  openCeremony: OpenCeremony
) {
  const store = useTournamentStore()
  const settings = useSettingsStore()
  const { t: trns } = useI18n()
  const { engineLabel } = useEngineLabels()

  // An automatic draw that could not meet the draw rules went ahead without
  // them (domain/draw/drawRules.ts); say so once, on the tournament it happened to.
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
      if (!same || fresh.length !== 1 || !settings.drawCeremony || ceremony.value) return
      const round = drawn.get(fresh[0])!
      if (round.matches.length < 2 || round.matches.some((m) => m.result)) return
      openCeremony({
        ...redrawCeremony(round, engineLabel(round.name), allTeams.value),
        action: "redraw",
      })
    },
    { immediate: true }
  )
}
