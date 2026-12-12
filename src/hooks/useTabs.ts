import {
  batch,
  type ReadonlySignal,
  useComputed,
  useSignal,
} from '@preact/signals'
import { useEffect } from 'preact/hooks'
import browser, { type Tabs } from 'webextension-polyfill'
import { type AccessTimes, recentAccess } from '../core/history'
import type { Preferences } from '../core/preferences'
import { prepareTab } from '../core/search'
import {
  countFilters,
  filterTabs,
  findTabs,
  moveTab,
  removeTab,
  type TabList,
  upsertTab,
} from '../core/tabList'

export function useTabs(
  query: ReadonlySignal<string>,
  history: ReadonlySignal<{ times: AccessTimes; frequency: AccessTimes }>,
  preferences: ReadonlySignal<Preferences>,
) {
  const tabs = useSignal<TabList>([])
  const currentWindowId = useSignal<number | undefined>()
  const isLoading = useSignal(true)
  const failed = useSignal(false)
  const privateWindow = useSignal(false)
  const localTabs = useComputed(() =>
    tabs.value.filter(
      ({ tab }) => Boolean(tab.incognito) === privateWindow.value,
    ),
  )
  const visibleTabs = useComputed(() =>
    filterTabs(localTabs.value, preferences.value, currentWindowId.value),
  )
  const times = useComputed(() =>
    privateWindow.value
      ? recentAccess(
          Object.fromEntries(
            localTabs.value.flatMap(({ tab }) =>
              tab.id != null && tab.lastAccessed
                ? [[tab.id, tab.lastAccessed]]
                : [],
            ),
          ),
        )
      : history.value.times,
  )
  const filterCounts = useComputed(() =>
    countFilters(
      visibleTabs.value,
      query.value,
      times.value,
      preferences.value,
      currentWindowId.value,
    ),
  )
  const filteredResults = useComputed(() =>
    findTabs(
      visibleTabs.value,
      query.value,
      times.value,
      preferences.value,
      currentWindowId.value,
      privateWindow.value ? {} : history.value.frequency,
    ),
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
          privateWindow.value = !!win.incognito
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
        [
          'title',
          'url',
          'favIconUrl',
          'audible',
          'mutedInfo',
          'discarded',
          'pinned',
        ].some((key) => key in change)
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

  return {
    privateWindow,
    localTabs,
    visibleTabs,
    currentWindowId,
    isLoading,
    failed,
    filteredResults,
    filterCounts,
  }
}
