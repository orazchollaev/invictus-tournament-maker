// tests/pages/tournament-settings/settingsSave.test.ts
import { beforeEach, describe, expect, it, vi } from "vitest"
import { computed } from "vue"
import { createPinia, setActivePinia } from "pinia"
import { makeTeams } from "@tests/domain/helpers"
import { useTeamsStore } from "@/data/teams/store"
import { useTournamentStore } from "@/data/tournament/store"
import { storedColor, tournamentColor } from "@/shared/constants/tournamentColors"
import { useTournamentSettingsDraft } from "@/pages/tournament-settings/composables/useTournamentSettingsDraft"

beforeEach(() => {
  setActivePinia(createPinia())
  useTeamsStore().teams = makeTeams(12)
})

function open(id: string) {
  const store = useTournamentStore()
  return useTournamentSettingsDraft(
    computed(() => id),
    computed(() => store.getById(id))
  )
}

function createSwiss() {
  const store = useTournamentStore()
  const ids = useTeamsStore().teams.map((t) => t.id)
  const id = store.createSwiss("Swiss", ids, {
    opponentCount: 4,
    potCount: 2,
    balanceHomeAway: true,
    drawType: "seeded",
    seed: 1,
  })
  return { store, id, swiss: () => store.getById(id)!.swiss! }
}

describe("saving the settings page", () => {
  it("has nothing to save until something is edited", () => {
    const { id } = createSwiss()
    const draft = open(id)
    expect(draft.hasChanges.value).toBe(false)
    draft.name.value = "  Swiss  "
    expect(draft.hasChanges.value).toBe(false)
    draft.name.value = "Swiss Cup"
    expect(draft.hasChanges.value).toBe(true)
  })

  /** Pots only exist in a seeded draw, so the fixture of the old type no longer fits. */
  it("draws a Swiss fixture again when only its draw type changed", () => {
    const { id, store, swiss } = createSwiss()
    const seed = swiss().seed
    const draft = open(id)
    draft.drawType.value = "random"
    draft.save()
    expect(store.getById(id)!.drawType).toBe("random")
    expect(swiss().seed).not.toBe(seed)
  })

  it("keeps the Swiss fixture when something else changed", () => {
    const { id, swiss } = createSwiss()
    const seed = swiss().seed
    const draft = open(id)
    draft.name.value = "Renamed"
    draft.save()
    expect(swiss().seed).toBe(seed)
  })

  /** An unpicked colour comes from the name, so a rename alone would swap it. */
  it("keeps the colour on screen through a rename", () => {
    const { id, store } = createSwiss()
    const draft = open(id)
    const color = draft.color.value
    for (const name of ["Alpha", "Beta", "Gamma"]) {
      draft.name.value = name
      draft.save()
      expect(storedColor(tournamentColor(store.getById(id)!))).toBe(color)
    }
  })

  it("writes the tournament to disk, so one Save is enough", () => {
    const { id, store } = createSwiss()
    const saveNow = vi.spyOn(store, "saveNow").mockResolvedValue(true)
    const draft = open(id)
    draft.name.value = "Renamed"
    draft.save()
    expect(saveNow).toHaveBeenCalledWith(id)
  })
})
