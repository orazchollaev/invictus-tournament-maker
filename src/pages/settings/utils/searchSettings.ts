/** The words one setting can be found by. */
export interface SearchEntry {
  label: string
  rest: string
}

/** Scripts written without spaces, where a match cannot be tied to the start of a word. */
const UNSPACED = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}]/u

/** Case, accents and punctuation out of the way, so "sürpriz", "SURPRIZ" and "surpriz" are one word. */
function fold(text: string): string {
  return text
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\p{M}'’‘ʻ]/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
}

function score(word: string, label: string, rest: string): number {
  if (label.startsWith(word)) return 4
  if (label.includes(` ${word}`)) return 3
  if (label.includes(word)) return 2
  return ` ${rest}`.includes(UNSPACED.test(word) ? word : ` ${word}`) ? 1 : 0
}

/** The entries every word of `query` matches, best first; a name counts more than its other words. */
export function searchSettings<T extends SearchEntry>(query: string, entries: T[]): T[] {
  const words = fold(query).split(" ").filter(Boolean)
  if (!words.length) return []
  return entries
    .map((entry) => {
      const label = fold(entry.label)
      const rest = fold(entry.rest)
      const scores = words.map((word) => score(word, label, rest))
      return { entry, total: scores.includes(0) ? 0 : scores.reduce((a, b) => a + b) }
    })
    .filter((hit) => hit.total > 0)
    .sort((a, b) => b.total - a.total)
    .map((hit) => hit.entry)
}
