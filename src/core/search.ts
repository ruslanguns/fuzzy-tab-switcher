import type { Tabs } from 'webextension-polyfill'

type SearchTab = Pick<Tabs.Tab, 'id' | 'url' | 'title'>

function fold(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
}

function prepareField(text: string) {
  if (/^[\x20-\x7e]*$/.test(text)) return { text, lower: text.toLowerCase() }
  let lower = ''
  const offsets: number[] = []
  for (const part of text.matchAll(/\P{M}\p{M}*|\p{M}+/gu)) {
    const value = fold(part[0])
    lower += value
    for (let i = 0; i < value.length; i++) offsets.push(part.index)
  }
  offsets.push(text.length)
  return { text, lower, offsets }
}

function prepareUrl(url: string) {
  try {
    const { hostname, pathname, search } = new URL(url)
    return {
      ...prepareField(`${hostname}${pathname}${search}`),
      hostname: hostname.replace(/\.$/, ''),
    }
  } catch {
    return { ...prepareField(url), hostname: '' }
  }
}

export function prepareTab<T extends SearchTab>(tab: T) {
  return {
    tab,
    title: prepareField(tab.title ?? ''),
    url: prepareUrl(tab.url ?? ''),
  }
}

const separators = new Set([' ', '-', '/', '.', '_'])

function points(text: string, index: number, adjacent: number) {
  const boundary = index === 0 || separators.has(text[index - 1])
  return 10 + (boundary ? 15 : 0) + adjacent * 5
}

interface Path {
  index: number
  score: number
  run: number
  next?: Path
}

// Scan backwards so each suffix is scored once. The leading run length
// determines the extra consecutive-match bonus when we prepend a character.
function bestSubsequence(pattern: string, text: string) {
  let cursor = 0
  for (let i = 0; i < pattern.length; i++) {
    cursor = text.indexOf(pattern[i], cursor) + 1
    if (!cursor) return null
  }

  const suffix = new Array<Path | undefined>(text.length + 1)
  for (let p = pattern.length - 1; p >= 0; p--) {
    let best: Path | undefined
    const last = text.length - (pattern.length - p)
    let next = suffix[last + 1]
    for (let i = last; i >= p; i--) {
      const previous = suffix[i]
      if (text[i] === pattern[p] && (next || p === pattern.length - 1)) {
        const adjacent = next?.index === i + 1 ? next.run : 0
        const score = points(text, i, adjacent) + (next?.score ?? 0)
        if (!best || score >= best.score) {
          best = { index: i, score, run: adjacent + 1, next }
        }
      }
      suffix[i] = best
      next = previous
    }
  }
  const matches: number[] = []
  for (let path = suffix[0]; path; path = path.next) matches.push(path.index)
  return suffix[0] ? { score: suffix[0].score, matches } : null
}

function match(pattern: string, text: string) {
  if (!pattern || pattern.length > text.length) return null
  const penalty = (text.length - pattern.length) * 0.01
  const start = text.indexOf(pattern)
  if (start !== -1) {
    const matches = Array.from({ length: pattern.length }, (_, i) => start + i)
    const score = matches.reduce(
      (sum, index, i) => sum + points(text, index, i),
      0,
    )
    return { score: score + 20 - penalty, matches }
  }
  const result = bestSubsequence(pattern, text)
  return result && { ...result, score: result.score - penalty }
}

// Only correct one edit in a whole word. Short identifiers and numbers
// are deliberately exact to avoid silently changing issue numbers.
function oneEdit(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a.length !== b.length)
    return (
      a.slice(i + Number(a.length > b.length)) ===
      b.slice(i + Number(b.length > a.length))
    )
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] &&
      a[i + 1] === b[i] &&
      a.slice(i + 2) === b.slice(i + 2))
  )
}

function corrected(pattern: string, text: string) {
  if (!/^\p{L}{4,32}$/u.test(pattern)) return null
  for (const part of text.matchAll(/[\p{L}\p{N}]+/gu)) {
    if (oneEdit(pattern, part[0]))
      return {
        score: 1,
        matches: Array.from(
          { length: part[0].length },
          (_, i) => part.index + i,
        ),
      }
  }
  return null
}

type Match = NonNullable<ReturnType<typeof match>>
function combine(field: ReturnType<typeof prepareField>, parts: Match[]) {
  if (!parts.length) return null
  const { offsets } = field
  if (parts.length === 1 && !offsets) return parts[0]
  const positions = new Set<number>()
  let score = 0
  for (const part of parts) {
    score += part.score
    for (const i of part.matches) {
      if (!offsets) positions.add(i)
      else {
        let end = i + 1
        while (offsets[end] === offsets[i]) end++
        for (let j = offsets[i]; j < offsets[end]; j++) positions.add(j)
      }
    }
  }
  return { score, matches: [...positions].sort((a, b) => a - b) }
}

type SearchOptions = {
  typos?: boolean
  ranking?: 'relevance' | 'recent' | 'frequent'
  frequency?: Record<number, number>
}

export function searchTabs<T extends SearchTab>(
  items: ReturnType<typeof prepareTab<T>>[],
  query: string,
  history: Record<number, number>,
  options: SearchOptions = {},
) {
  const tokens = [...new Set(fold(query).split(/\s+/).filter(Boolean))]
  const exclude = tokens
    .filter((word) => word.startsWith('!') && word.length > 1)
    .map((word) => word.slice(1))
  const include = tokens.filter(
    (word) => !word.startsWith('!') || word.length === 1,
  )
  return items
    .flatMap(({ tab, title, url }) => {
      if (
        exclude.some(
          (term) => title.lower.includes(term) || url.lower.includes(term),
        )
      )
        return []
      const titles: Match[] = [],
        urls: Match[] = []
      let score = 0,
        quality = 0
      for (const term of include) {
        let a = match(term, title.lower),
          b = match(term, url.lower)
        if (!a && !b && options.typos) {
          a = corrected(term, title.lower)
          b = corrected(term, url.lower)
        }
        if (!a && !b) return []
        if (a) titles.push(a)
        if (b) urls.push(b)
        if (title.lower.includes(term) || url.lower.includes(term)) quality++
        score += Math.max(a?.score ?? 0, (b?.score ?? 0) * 1.5)
      }
      return [
        {
          tab,
          titleMatch: combine(title, titles),
          urlMatch: combine(url, urls),
          displayUrl: url.text,
          hostname: url.hostname,
          quality,
          score,
          lastAccess: tab.id == null ? 0 : (history[tab.id] ?? 0),
          frequency: tab.id == null ? 0 : (options.frequency?.[tab.id] ?? 0),
        },
      ]
    })
    .sort(
      (a, b) =>
        b.quality - a.quality ||
        (options.ranking === 'frequent'
          ? b.frequency - a.frequency
          : options.ranking === 'recent'
            ? b.lastAccess - a.lastAccess
            : 0) ||
        b.score - a.score ||
        b.lastAccess - a.lastAccess,
    )
}
