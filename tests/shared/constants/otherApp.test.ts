import { describe, expect, it } from "vitest"
import { otherAppPromptDue } from "@/shared/constants/otherApp"

describe("otherAppPromptDue", () => {
  it("waits for the 6th launch, then repeats every 12th", () => {
    const due = Array.from({ length: 30 }, (_, i) => i + 1).filter(otherAppPromptDue)
    expect(due).toEqual([6, 18, 30])
  })

  it("never shares a launch with the support prompt (4th, then every 8th)", () => {
    for (let n = 4; n <= 500; n += 8) expect(otherAppPromptDue(n)).toBe(false)
  })
})
