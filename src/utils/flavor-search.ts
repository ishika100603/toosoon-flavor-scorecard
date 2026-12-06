// One search rule for every flavor search box (header, flavor picker, scorecard).
// Slugs are hyphenated ("lifecycle-ter-re-lyn-test") but people type words
// ("lifecycle test", "terrylin"), so both sides drop everything but letters and
// digits, every typed word has to appear, and longer words may be off by a
// letter or two.

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '')

export const searchWords = (query: string) =>
  query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)

// Fewest edits to turn `word` into some stretch of `text` (Sellers' algorithm).
function closestEdits(word: string, text: string) {
  let prev = new Array(text.length + 1).fill(0)
  for (let i = 1; i <= word.length; i++) {
    const cur = [i]
    for (let j = 1; j <= text.length; j++) {
      const cost = word[i - 1] === text[j - 1] ? 0 : 1
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost)
    }
    prev = cur
  }
  return Math.min(...prev)
}

const allowedEdits = (word: string) => (word.length >= 7 ? 2 : word.length >= 5 ? 1 : 0)

export function matchesSearch(query: string, ...fields: (string | null | undefined)[]) {
  const words = searchWords(query)
  if (!words.length) return true
  const text = squash(fields.filter(Boolean).join(' '))
  return words.every((w) => text.includes(w) || (allowedEdits(w) > 0 && closestEdits(w, text) <= allowedEdits(w)))
}
