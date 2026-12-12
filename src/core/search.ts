import type { Tabs } from 'webextension-polyfill'

type SearchTab = Pick<Tabs.Tab, 'id' | 'url' | 'title'>

function prepareField(text: string) {
  return { text, lower: text.toLowerCase() }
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

export function searchTabs<T extends SearchTab>(
  items: ReturnType<typeof prepareTab<T>>[],
  query: string,
  history: Record<number, number>,
) {
  const pattern = query.toLowerCase()
  return items
    .flatMap(({ tab, title, url }) => {
      const titleMatch = match(pattern, title.lower)
      const urlMatch = match(pattern, url.lower)
      if (pattern && !titleMatch && !urlMatch) return []
      return [
        {
          tab,
          titleMatch,
          urlMatch,
          displayUrl: url.text,
          hostname: url.hostname,
          score: Math.max(titleMatch?.score ?? 0, (urlMatch?.score ?? 0) * 1.5),
          lastAccess: tab.id == null ? 0 : (history[tab.id] ?? 0),
        },
      ]
    })
    .sort((a, b) => b.score - a.score || b.lastAccess - a.lastAccess)
}
