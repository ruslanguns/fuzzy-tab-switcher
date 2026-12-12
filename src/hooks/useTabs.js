import { batch, useComputed, useSignal } from '@preact/signals'
import { useEffect } from 'preact/hooks'
import browser from 'webextension-polyfill'
import { prepareTab, searchTabs } from '../core/search'

export function useTabs(query, history) {
  const tabs = useSignal([])
  const currentWindowId = useSignal(null)
  const isLoading = useSignal(true)
  const failed = useSignal(false)
  const filteredResults = useComputed(() =>
    searchTabs(tabs.value, query.value, history.value),
  )

  useEffect(() => {
    let revision = 0
    const refresh = async () => {
      const request = ++revision
      try {
        const [allTabs, win] = await Promise.all([
          browser.tabs.query({}),
          browser.windows.getCurrent(),
        ])
        if (request !== revision) return
        batch(() => {
          currentWindowId.value = win.id
          tabs.value = allTabs.map(prepareTab)
          failed.value = false
        })
      } catch {
        if (request === revision) failed.value = true
      } finally {
        if (request === revision) isLoading.value = false
      }
    }

    refresh()
    const events = [
      browser.tabs.onCreated,
      browser.tabs.onUpdated,
      browser.tabs.onRemoved,
    ]
    for (const event of events) event.addListener(refresh)
    return () => {
      revision++
      for (const event of events) event.removeListener(refresh)
    }
  }, [])

  return { currentWindowId, isLoading, failed, filteredResults }
}
