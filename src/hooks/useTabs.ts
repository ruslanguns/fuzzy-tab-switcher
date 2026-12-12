import {
  batch,
  type ReadonlySignal,
  useComputed,
  useSignal,
} from '@preact/signals'
import { useEffect } from 'preact/hooks'
import browser, { type Tabs } from 'webextension-polyfill'
import type { AccessTimes } from '../core/history'
import type { Preferences } from '../core/preferences'
import { prepareTab } from '../core/search'
import {
  filterTabs,
  findTabs,
  moveTab,
  removeTab,
  type TabList,
  upsertTab,
} from '../core/tabList'

export function useTabs(
  query: ReadonlySignal<string>,
  history: ReadonlySignal<AccessTimes>,
  preferences: ReadonlySignal<Preferences>,
) {
  const tabs = useSignal<TabList>([])
  const currentWindowId = useSignal<number | undefined>()
  const isLoading = useSignal(true)
  const failed = useSignal(false)
  const visibleTabs = useComputed(() =>
    filterTabs(tabs.value, preferences.value, currentWindowId.value),
  )
  const filteredResults = useComputed(() =>
    findTabs(visibleTabs.value, query.value, history.value, preferences.value),
  )

  useEffect(() => {
    let revision = 0
    // Replay events received during a snapshot before showing the new list.
    type Change = (items: TabList) => TabList
    let pending: Change[] | undefined
    const apply = (change: Change) => {
      if (pending) pending.push(change)
      else tabs.value = change(tabs.peek())
    }
    const refresh = async () => {
      const request = ++revision
      const changes: Change[] = []
      pending = changes
      try {
        const [allTabs, win] = await Promise.all([
          browser.tabs.query({}),
          browser.windows.getCurrent(),
        ])
        if (request !== revision) return
        batch(() => {
          currentWindowId.value = win.id
          tabs.value = changes.reduce<TabList>(
            (items, change) => change(items),
            allTabs.map(prepareTab),
          )
          failed.value = false
        })
      } catch {
        if (request === revision) failed.value = true
      } finally {
        if (request === revision) {
          pending = undefined
          isLoading.value = false
        }
      }
    }

    const created = (tab: Tabs.Tab) => apply((items) => upsertTab(items, tab))
    const updated: Parameters<typeof browser.tabs.onUpdated.addListener>[0] = (
      _id,
      change,
      tab,
    ) => {
      if (
        ['title', 'url', 'favIconUrl', 'audible'].some((key) => key in change)
      )
        created(tab)
    }
    const removed = (id: number) => apply((items) => removeTab(items, id))
    const moved = (id: number, { toIndex }: { toIndex: number }) =>
      apply((items) => moveTab(items, id, toIndex))
    const { onCreated, onUpdated, onRemoved, onMoved, onAttached, onReplaced } =
      browser.tabs
    onCreated.addListener(created)
    onUpdated.addListener(updated)
    onRemoved.addListener(removed)
    onMoved.addListener(moved)
    onAttached.addListener(refresh)
    onReplaced?.addListener(refresh)
    refresh()
    return () => {
      revision++
      onCreated.removeListener(created)
      onUpdated.removeListener(updated)
      onRemoved.removeListener(removed)
      onMoved.removeListener(moved)
      onAttached.removeListener(refresh)
      onReplaced?.removeListener(refresh)
    }
  }, [])

  return { currentWindowId, isLoading, failed, filteredResults }
}
