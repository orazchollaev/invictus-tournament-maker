import { afterEach, describe, expect, it, vi } from "vitest"
import { effectScope, ref } from "vue"
import type { Player } from "@/domain/types/player"
import type { Team } from "@/domain/types/team"
import { createLiveMatch, HALF_TIME_MINUTE } from "@/domain"
import { useManagerMatch } from "@/features/match/composables/useManagerMatch"

const POSITION_CYCLE = [
  "GK",
  "DEF",
  "DEF",
  "DEF",
  "DEF",
  "MID",
  "MID",
  "MID",
  "FWD",
  "FWD",
] as const

function squad(teamId: string, size = 16): Player[] {
  return Array.from({ length: size }, (_, i) => ({
    id: `${teamId}-p${i}`,
    teamId,
    name: `${teamId} player ${i}`,
    position: POSITION_CYCLE[i % POSITION_CYCLE.length],
    power: 60,
  }))
}

function team(id: string): Team {
  return { id, name: id, color: "#333333", power: 60 }
}

/**
 * `useManagerMatch` calls `onScopeDispose`, so it needs to run inside one —
 * the way a component setup provides it for free. Nothing here calls
 * `.start()`, so the RAF loop never runs; only the plain state transitions
 * `substitute()` performs are under test.
 */
function withMatch<T>(fn: (match: ReturnType<typeof useManagerMatch>) => T): T {
  const scope = effectScope()
  try {
    return scope.run(() => {
      const state = createLiveMatch({
        homeTeam: team("h"),
        awayTeam: team("a"),
        homeSquad: squad("h"),
        awaySquad: squad("a"),
        managedSide: "home",
      })
      // A change made at kick-off (minute 0) is recorded from minute 1 — the
      // earliest a substitution can actually take the field — so the clock
      // has to have moved on at least once for it to show up on the pitch.
      state.minute = 1
      const match = useManagerMatch(state, "home", ref(1))
      return fn(match)
    })!
  } finally {
    scope.stop()
  }
}

describe("useManagerMatch.substitute", () => {
  it("reports success and updates the pitch when the change is legal", () => {
    withMatch((match) => {
      const outSlot = match.pitch.value[0]
      const inPlayer = { ...match.bench.value[0] }
      const ok = match.substitute(outSlot, inPlayer)

      expect(ok).toBe(true)
      expect(match.pitch.value.some((slot) => slot.playerId === inPlayer.id)).toBe(true)
      expect(match.pitch.value.includes(outSlot)).toBe(false)
    })
  })

  it("reports failure and leaves the pitch untouched for a slot no longer out there", () => {
    withMatch((match) => {
      const staleOutSlot = { ...match.pitch.value[0] } // a copy, not the live slot object
      const inPlayer = match.bench.value[0]
      const before = match.pitch.value

      const ok = match.substitute(staleOutSlot, inPlayer)

      expect(ok).toBe(false)
      expect(match.pitch.value).toBe(before)
    })
  })

  it("reports failure for a player who isn't actually on the bench", () => {
    withMatch((match) => {
      const outSlot = match.pitch.value[0]
      // Same id as someone already out there — not a real bench player.
      const disguised: Player = {
        id: match.pitch.value[1].playerId!,
        teamId: "h",
        name: "disguised",
        position: "DEF",
        power: 60,
      }

      const ok = match.substitute(outSlot, disguised)

      expect(ok).toBe(false)
    })
  })
})

describe("useManagerMatch, running", () => {
  afterEach(() => vi.unstubAllGlobals())

  /** Runs the clock by hand: each call plays `frames` animation frames, 100 ms apart. */
  function running(
    fn: (match: ReturnType<typeof useManagerMatch>, run: (n: number) => void) => void
  ) {
    let next: FrameRequestCallback | null = null
    let now = 1000
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      next = cb
      return 1
    })
    vi.stubGlobal("cancelAnimationFrame", () => (next = null))
    vi.spyOn(performance, "now").mockReturnValue(now)
    const run = (frames: number) => {
      for (let i = 0; i < frames; i++) {
        const cb = next
        next = null
        cb?.((now += 100))
      }
    }
    const scope = effectScope()
    scope.run(() => {
      const state = createLiveMatch({
        homeTeam: team("h"),
        awayTeam: team("a"),
        homeSquad: squad("h"),
        awaySquad: squad("a"),
        managedSide: "home",
        askOnInjury: true,
      })
      const match = useManagerMatch(state, "home", ref(10))
      match.start()
      fn(match, run)
    })
    scope.stop()
  }

  /** Runs until `done`, answering any injury on the way. */
  function runUntil(
    match: ReturnType<typeof useManagerMatch>,
    run: (n: number) => void,
    done: () => boolean
  ) {
    for (let i = 0; i < 5000 && !done(); i++) {
      if (match.injured.value) match.resolveInjury()
      run(1)
    }
  }

  it("waits at half-time until the manager carries on", () => {
    running((match, run) => {
      runUntil(match, run, () => match.awaitingResume.value)
      if (match.injured.value) match.resolveInjury()
      expect(match.clock.value).toBe(HALF_TIME_MINUTE)

      run(300)
      expect(match.clock.value).toBe(HALF_TIME_MINUTE)

      match.resume()
      run(20)
      expect(match.clock.value).toBeGreaterThan(HALF_TIME_MINUTE)
    })
  })

  it("holds the clock while an injured player waits to be replaced", () => {
    // Injuries are rare, so matches are played until one turns up.
    let seen = false
    for (let i = 0; i < 200 && !seen; i++) {
      running((match, run) => {
        for (let f = 0; f < 5000 && !match.finished.value && !match.injured.value; f++) {
          if (match.awaitingResume.value) match.resume()
          run(1)
        }
        if (!match.injured.value) return
        seen = true
        const minute = match.clock.value
        run(300)
        expect(match.clock.value).toBe(minute)
        const before = match.subsLeft.value
        expect(match.resolveInjury(match.bench.value[0])).toBe(true)
        expect(match.injured.value).toBeNull()
        expect(match.subsLeft.value).toBe(before - 1)
      })
    }
    expect(seen).toBe(true)
  })
})
