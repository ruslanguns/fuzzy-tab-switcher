import type { Tabs } from 'webextension-polyfill'
import { filters } from './actions'
import { duplicateGroups } from './addresses'
import type { Preferences } from './preferences'
import { prepareTab, searchTabs } from './search'

export type Tab = Partial<
  Pick<
    Tabs.Tab,
    | 'active'
    | 'discarded'
    | 'mutedInfo'
    | 'pinned'
    | 'incognito'
    | 'cookieStoreId'
    | 'lastAccessed'
  >
> &
  Pick<
    Tabs.Tab,
    'id' | 'windowId' | 'index' | 'title' | 'url' | 'audible' | 'favIconUrl'
  >
export type TabList = ReturnType<typeof prepareTab<Tab>>[]

export function upsertTab(items: TabList, tab: Tab) {
  const pos = items.findIndex((item) => item.tab.id === tab.id)
  const updated = items.slice()
  const item = prepareTab(tab)
  if (pos !== -1) {
    updated[pos] = item
    return updated
  }
  const first = items.findIndex((item) => item.tab.windowId === tab.windowId)
  if (first === -1) updated.push(item)
  else updated.splice(first + tab.index, 0, item)
  return updated
}

export function removeTab(items: TabList, id: number) {
  return items.filter((item) => item.tab.id !== id)
}

export function moveTab(items: TabList, id: number, index: number) {
  const item = items.find((entry) => entry.tab.id === id)
  if (!item) return items
  return upsertTab(removeTab(items, id), { ...item.tab, index })
}

export function filterTabs(
  items: TabList,
  prefs: Preferences,
  currentWindowId: number | undefined,
) {
  if (prefs.scope === 'all' && !prefs.excluded.length) return items
  return items.filter(
    ({ tab, url }) =>
      (prefs.scope === 'all' || tab.windowId === currentWindowId) &&
      !prefs.excluded.some(
        (domain) =>
          url.hostname === domain || url.hostname.endsWith(`.${domain}`),
      ),
  )
}

export function findTabs(
  items: TabList,
  query: string,
  history: Record<number, number>,
  prefs: Preferences,
  currentWindowId?: number,
  frequency: Record<number, number> = {},
) {
  const words = query.trim().split(/\s+/)
  const active = filters.filter((key) =>
    words.some((w) => w.toLowerCase() === `:${key}`),
  )
  const terms = words.filter(
    (w) => !active.some((key) => w.toLowerCase() === `:${key}`),
  )
  const alias = prefs.aliases.find(
    (entry) => entry.name === terms[0]?.toLowerCase(),
  )
  if (alias) terms[0] = alias.domain
  const duplicates = active.includes('duplicates')
    ? new Set(
        duplicateGroups(
          items.map((item) => item.tab),
          prefs.ignoreTracking,
        ).flat(),
      )
    : null
  const matches = items.filter(({ tab, url }) => {
    if (
      alias &&
      url.hostname !== alias.domain &&
      !url.hostname.endsWith(`.${alias.domain}`)
    )
      return false
    return active.every((key) => {
      switch (key) {
        case 'audio':
          return tab.audible
        case 'muted':
          return tab.mutedInfo?.muted
        case 'pinned':
          return tab.pinned
        case 'here':
          return tab.windowId === currentWindowId
        case 'other':
          return tab.windowId !== currentWindowId
        case 'sleeping':
          return tab.discarded
        case 'duplicates':
          return duplicates?.has(tab)
        case 'recent':
          return (
            tab.id != null &&
            history[tab.id] &&
            (prefs.recentScope === 'all' || tab.windowId === currentWindowId)
          )
        default:
          return false
      }
    })
  })
  const recent = active.includes('recent')
  const browserOrder = !query.trim() && prefs.order === 'browser'
  const results = searchTabs(
    matches,
    terms.join(' '),
    browserOrder ? {} : history,
    {
      typos: prefs.typos,
      frequency,
      ranking: recent ? 'recent' : browserOrder ? 'relevance' : prefs.ranking,
    },
  )
  // Preserve actual recency for duplicate protection even in browser order.
  if (browserOrder)
    for (const r of results) r.lastAccess = history[r.tab.id ?? -1] ?? 0
  return results
}
