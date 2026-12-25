// Every locale carries exactly the English keys: a missing one shows the raw
// key path to users of that language, an extra one is dead text.
import { describe, expect, it } from "vitest"
import en from "@/shared/i18n/locales/en"

const locales = import.meta.glob<{ default: Record<string, unknown> }>(
  "@/shared/i18n/locales/*.ts",
  {
    eager: true,
  }
)

function keys(obj: Record<string, unknown>, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === "object" ? keys(v as Record<string, unknown>, `${prefix}${k}.`) : [prefix + k]
  )
}

const reference = keys(en).sort()

describe("locales", () => {
  for (const [path, mod] of Object.entries(locales)) {
    it(`${path} has the same keys as en`, () => {
      expect(keys(mod.default).sort()).toEqual(reference)
    })
  }
})
