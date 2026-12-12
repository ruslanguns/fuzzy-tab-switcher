import { type Filter, filters } from './actions'
import { sourceQuery } from './library'

export function toggleFilter(active: Filter[], key: Filter) {
  if (active.includes(key)) return active.filter((item) => item !== key)
  const opposite =
    key === 'here' ? 'other' : key === 'other' ? 'here' : undefined
  return [...active.filter((item) => item !== opposite), key]
}

// Keep the editable text separate from filter chips. A provider owns its entire query.
export function splitQuery(value: string) {
  let active: Filter[] = []
  if (!value.includes(':') || sourceQuery(value)) return { text: value, active }
  const text = value.replace(/:([a-z]+)(?=\s|$)\s?/gi, (token, name, index) => {
    if (index && !/\s/.test(value[index - 1])) return token
    const key = filters.find((item) => item === name.toLowerCase())
    if (!key) return token
    if (!active.includes(key)) active = toggleFilter(active, key)
    return ''
  })
  return {
    text: active.length && !/\s$/.test(value) ? text.trimEnd() : text,
    active,
  }
}

export function withFilters(text: string, active: Filter[]) {
  if (!active.length || sourceQuery(text)) return text
  return [...active.map((key) => `:${key}`), text].join(' ')
}

export function palettePrompt(text: string) {
  const match = /(^|\s)([:>])([^\s]*)$/.exec(text)
  if (!match || sourceQuery(text) || splitQuery(match[0].trim()).active.length)
    return
  return {
    mode: match[2] === ':' ? ('filters' as const) : ('actions' as const),
    term: match[3],
    base: text.slice(0, match.index).trimEnd(),
  }
}

function normalize(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
}

export function matchChoices<
  T extends { label: string; keywords?: string; description?: string },
>(items: T[], value: string) {
  const search = normalize(value.trim().replace(/^[:>]/, ''))
  if (!search) return items
  const words = search.split(/\s+/)
  return items
    .flatMap((item) => {
      const name = normalize(item.label)
      const aliases = normalize(item.keywords ?? '')
      const haystack = `${name} ${aliases} ${normalize(item.description ?? '')}`
      if (!words.every((word) => haystack.includes(word))) return []
      const rank = name.startsWith(search)
        ? 0
        : aliases.startsWith(search)
          ? 1
          : name.includes(search)
            ? 2
            : 3
      return [{ item, rank }]
    })
    .sort((a, b) => a.rank - b.rank)
    .map(({ item }) => item)
}
