import { computed, shallowRef } from "vue"
import { blankStats, extraTimeGoalsOf, statsOf } from "@/domain"
import type { MatchResult, MatchStats } from "@/domain/types/tournament"
import type { MatchContext, MatchFixture } from "./useMatchContext"

/** Opening the minute-by-minute editor on the right report. */
export function useMatchEditor(
  fixture: MatchFixture & { result: MatchResult | null | undefined; canSimulate?: boolean },
  { statsFor }: MatchContext,
  /** The score as it stands in the fields. */
  currentScore: () => MatchResult
) {
  /** The report the editor opens on; null while the editor is closed. */
  const editorBase = shallowRef<MatchStats | null>(null)

  /** Needs the fixture id for the same reason Live does: the edited report rides the stash. */
  const canEdit = computed(
    () => !!fixture.canSimulate && !!fixture.matchId && !!fixture.homeTeam && !!fixture.awayTeam
  )

  /**
   * Start from the saved report if there is one. Otherwise from a generated one
   * that fits the score as it stands — or, with nothing entered yet, from just
   * the starting elevens, so an empty match is built up from the first goal.
   */
  function openEditor() {
    if (!fixture.homeTeam || !fixture.awayTeam) return
    const stored = statsOf(fixture.result)
    if (stored) {
      editorBase.value = stored
      return
    }
    const score = fixture.result ?? currentScore()
    const extraTimeGoals = extraTimeGoalsOf(score)
    const generated = statsFor({ result: score, ...(extraTimeGoals ? { extraTimeGoals } : {}) })
    const isEmpty = !fixture.result && !score.home && !score.away
    editorBase.value = isEmpty ? blankStats(generated) : generated
  }

  function closeEditor() {
    editorBase.value = null
  }

  return { editorBase, canEdit, openEditor, closeEditor }
}
