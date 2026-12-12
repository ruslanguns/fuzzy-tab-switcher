import type { Tabs } from 'webextension-polyfill'
import type { Preferences } from './preferences'
import { prepareTab, searchTabs } from './search'

type Tab = Pick<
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
) {
  const alias = prefs.aliases.find(
    (entry) => entry.name === query.trim().toLowerCase(),
  )
  const order = !query && prefs.order === 'browser' ? {} : history
  if (!alias) return searchTabs(items, query, order)
  const matches = items.filter(
    ({ url }) =>
      url.hostname === alias.domain ||
      url.hostname.endsWith(`.${alias.domain}`),
  )
  return searchTabs(matches, alias.domain, order)
}
