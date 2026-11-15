// Friendlies played this session.
//
// Held at module scope, so the list survives leaving the compare page and
// coming back — but deliberately not persisted: it is gone when the app
// closes, and a friendly never reaches history, stats or a save file.
import { computed, ref, type Ref } from "vue"
import type { FriendlyMatch } from "@/modules/teams/utils/friendly"

/** Across every pairing. Old ones fall off so a long session stays light. */
const MAX_KEPT = 50

/** Newest first. */
const played = ref<FriendlyMatch[]>([])

export function useFriendlies(homeId: Ref<string>, awayId: Ref<string>) {
  /** This pairing's friendlies, whichever side was at home. */
  const forPair = computed(() =>
    played.value.filter(
      (m) =>
        (m.homeId === homeId.value && m.awayId === awayId.value) ||
        (m.homeId === awayId.value && m.awayId === homeId.value)
    )
  )

  function keep(match: FriendlyMatch) {
    played.value = [match, ...played.value].slice(0, MAX_KEPT)
  }

  return { forPair, keep }
}
