// engine/draw/previousDraw.ts
//
// "Use last season's draw": the order that, handed back to the builders as an
// already drawn one, puts every team where it was.
import type { Group, Round, Tournament } from "@/modules/tournament/types"
import { isCustomFormat } from "@/engine/formats/kinds"
import { entryPhases } from "@/engine/phases/graph"

/**
 * Groups are dealt round-robin (position i goes to group i % groupCount), so
 * reading them column by column is what reproduces them.
 */
function groupsDrawOrder(groups: Group[]): string[] {
  const depth = groups.reduce((max, g) => Math.max(max, g.teamIds.length), 0)
  const out: string[] = []
  for (let pos = 0; pos < depth; pos++) {
    for (const group of groups) {
      const id = group.teamIds[pos]
      if (id) out.push(id)
    }
  }
  return out
}

/**
 * A bracket takes its teams bye-front: the ones with nobody to play, then the
 * ties as home and away, each in slot order (see packDirectSlots).
 */
function bracketDrawOrder(firstRound: Round): string[] {
  const sides = firstRound.matches.map((m) => [m.homeId, m.awayId].filter((id) => id !== null))
  return [
    ...sides.filter((s) => s.length === 1).flat(),
    ...sides.filter((s) => s.length === 2).flat(),
  ]
}

/** Everything drawn from the starting field, in the order that draws it again. */
export function previousDrawOrder(t: Tournament): string[] {
  const drawn = isCustomFormat(t) ? entryPhases(t.phases ?? [], t.phaseEdges ?? [])[0] : t
  if (drawn?.groups?.length) return groupsDrawOrder(drawn.groups)
  const first = drawn?.rounds?.[0]
  return first?.matches.length ? bracketDrawOrder(first) : [...t.teamIds]
}
