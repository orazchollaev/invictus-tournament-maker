// engine/events/sideState.ts
//
// One side during a match: its eleven, who has been sent off and who has come on.
import type { LineupSlot, Lineup } from "./lineup"

export type Side = "home" | "away"

/**
 * A slot that has left the field, and when.
 *
 * Kept as the slot itself rather than a player id: a short squad fields
 * several anonymous "Unknown Player" slots, all with a null id, and sending
 * one off must not take the other ten off with it.
 */
export interface Dismissal {
  slot: LineupSlot
  minute: number
}

/**
 * A substitution: `outSlot` is a reference into the starting lineup,
 * `inSlot` is a freshly minted slot for whoever replaced him (a bench
 * player if the squad had one for that position, otherwise another
 * anonymous "Unknown Player").
 *
 * `reason` and `injuryMatches` ride straight through to the `Substitution`
 * the caller sees — see modules/tournament/types.ts and engine/simulation/injuries.ts
 * for what they mean and who reads them.
 */
export interface SubRecord {
  outSlot: LineupSlot
  inSlot: LineupSlot
  minute: number
  reason: "tactical" | "injury"
  injuryMatches?: number
}

/** One side's eleven, plus whoever has already been sent off or subbed. */
export interface SideState {
  lineup: Lineup
  dismissals: Dismissal[]
  subs: SubRecord[]
}

/**
 * Who is still on the pitch in a given minute.
 *
 * Substitutions are applied before dismissals: a player can only be sent
 * off while he is actually out there, on the pitch he was subbed onto (or
 * still in, if not subbed at all) — never his replacement's dismissal
 * landing on a slot that already left.
 *
 * A dismissal in the same minute counts as already gone — "sent off 63',
 * scored 63'" is exactly the contradiction this exists to prevent, and the
 * one minute it costs a legitimate goal is not worth the confusion. Subs
 * follow the same same-minute rule.
 */
export function onPitch(state: SideState, minute: number): Lineup {
  let pool = state.lineup

  if (state.subs.length) {
    const active = state.subs.filter((s) => s.minute <= minute)
    if (active.length) {
      // Each change swaps one shirt for another *in place*, in the order the
      // changes were made. Filtering the departed out and appending the
      // arrivals looks equivalent and is not: a substitute who is himself
      // later substituted is not in `lineup`, so nothing gets filtered and
      // the side ends up fielding twelve.
      pool = [...pool]
      for (const sub of active) {
        const index = pool.indexOf(sub.outSlot)
        if (index >= 0) pool[index] = sub.inSlot
      }
    }
  }

  if (state.dismissals.length) {
    const off = new Set(state.dismissals.filter((d) => d.minute <= minute).map((d) => d.slot))
    if (off.size) pool = pool.filter((slot) => !off.has(slot))
  }

  return pool
}
