import type { Tabs } from 'webextension-polyfill'
import { prepareTab } from './search'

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
