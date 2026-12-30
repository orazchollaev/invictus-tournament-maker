import { describe, expect, it } from "vitest"
import en from "@/shared/i18n/locales/en"
import { defaultSettings } from "@/data/settings/defaults"
import { MORE_ITEMS, SETTING_CATEGORIES } from "@/pages/settings/utils/settingsIndex"
import { searchSettings } from "@/pages/settings/utils/searchSettings"

const groups = SETTING_CATEGORIES.flatMap((c) => c.groups)
const items = [...groups.flatMap((g) => g.items), ...MORE_ITEMS]

const text = (key: string) =>
  key.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], en)

describe("SETTING_CATEGORIES", () => {
  it("lists every setting once", () => {
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length)
  })

  it("names only settings and texts that exist", () => {
    const settings = defaultSettings()
    for (const item of items) {
      const keys = [
        item.label,
        item.desc,
        ...(item.type === "options" ? item.options.map((o) => o.label) : []),
      ]
      if (item.type === "range") {
        for (let v = item.min; v <= item.max; v += item.step) keys.push(item.word(v))
      }
      for (const key of keys) if (key) expect(text(key), key).toBeTypeOf("string")
      if ((item.type === "toggle" || item.type === "options") && !item.id.startsWith("music.")) {
        expect(settings).toHaveProperty(item.id)
      }
    }
    for (const c of SETTING_CATEGORIES) {
      for (const key of [c.title, c.contents, ...c.groups.flatMap((g) => g.title ?? [])]) {
        expect(text(key), key).toBeTypeOf("string")
      }
    }
  })
})

describe("searchSettings", () => {
  const entries = [
    { label: "Sürpriz faktörü", rest: "şans Simülasyon" },
    { label: "Eleme kurası", rest: "torba Yeni Turnuva" },
    { label: "Kura çekimini göster", rest: "tören" },
    { label: "Form faktörü", rest: "Simülasyon 3 puan" },
    { label: "テーマ", rest: "夜間モード" },
  ]
  const find = (query: string) => searchSettings(query, entries).map((e) => e.label)

  it("ignores case, accents and dotless i", () => {
    expect(find("SURPRIZ")).toEqual(["Sürpriz faktörü"])
    expect(find("KURASI")).toEqual(["Eleme kurası"])
  })

  it("puts a name starting with the word first", () => {
    expect(find("kura")).toEqual(["Kura çekimini göster", "Eleme kurası"])
  })

  it("wants every word, and other words only from their start", () => {
    expect(find("faktor sans")).toEqual(["Sürpriz faktörü"])
    expect(find("lasyon")).toEqual([])
  })

  it("matches inside text written without spaces", () => {
    expect(find("モード")).toEqual(["テーマ"])
  })

  it("finds nothing for blanks and punctuation", () => {
    expect(find("  ")).toEqual([])
    expect(find("?!")).toEqual([])
  })
})
