import browser from 'webextension-polyfill'
import {
  CMD_QUICK_SWITCH,
  STORAGE_KEY_HISTORY,
  STORAGE_KEY_TOGGLE,
} from './constants'
import {
  forgetTab,
  historyQueue,
  recentAccess,
  recordActivation,
  restoreHistory,
} from './core/history'

const enqueue = historyQueue((error) =>
  console.error('Tab history update failed', error),
)
const storage = browser.storage.local
async function readWindows() {
  const data = await storage.get([STORAGE_KEY_TOGGLE, STORAGE_KEY_HISTORY])
  return restoreHistory(
    data[STORAGE_KEY_TOGGLE],
    recentAccess(data[STORAGE_KEY_HISTORY]),
  )
}
const saveWindows = (windows) => storage.set({ [STORAGE_KEY_TOGGLE]: windows })

// Private quick-switch lists live only for the lifetime of this worker.
const privateWindows = {}
async function activate(windowId, tabId, now, incognito) {
  if (incognito) {
    recordActivation(privateWindows, windowId, tabId)
    return
  }
  const data = await storage.get([
    STORAGE_KEY_HISTORY,
    STORAGE_KEY_TOGGLE,
    'fts_frequency',
  ])
  const times = recentAccess(data[STORAGE_KEY_HISTORY], now)
  const windows = restoreHistory(data[STORAGE_KEY_TOGGLE], times)
  recordActivation(windows, windowId, tabId)
  const counts = data.fts_frequency ?? {}
  const frequency = Object.fromEntries(
    Object.keys(times).map((id) => [id, counts[id] ?? 0]),
  )
  frequency[tabId] = (frequency[tabId] ?? 0) + 1
  times[tabId] = now
  await storage.set({
    [STORAGE_KEY_TOGGLE]: windows,
    [STORAGE_KEY_HISTORY]: times,
    fts_frequency: frequency,
  })
}

browser.tabs.onActivated.addListener(({ tabId, windowId }) => {
  const now = Date.now()
  const current = browser.tabs.get(tabId).catch(() => null)
  return enqueue(async () => {
    const tab = await current
    if (tab?.windowId === windowId)
      await activate(windowId, tabId, now, tab.incognito)
  })
})

// Focusing a different window can leave its active tab unchanged.
browser.windows.onFocusChanged.addListener((windowId) => {
  if (windowId === browser.windows.WINDOW_ID_NONE) return
  const now = Date.now()
  const active = browser.tabs.query({ windowId, active: true }).catch(() => [])
  return enqueue(async () => {
    const [tab] = await active
    if (tab?.id != null) await activate(windowId, tab.id, now, tab.incognito)
  })
})

browser.windows.onRemoved.addListener((windowId) =>
  enqueue(async () => {
    const windows = await readWindows()
    delete privateWindows[windowId]
    delete windows[windowId]
    await saveWindows(windows)
  }),
)

browser.tabs.onRemoved.addListener((tabId, { windowId }) =>
  enqueue(async () => {
    const data = await storage.get([
      STORAGE_KEY_HISTORY,
      STORAGE_KEY_TOGGLE,
      'fts_frequency',
    ])
    const windows = restoreHistory(data[STORAGE_KEY_TOGGLE])
    const times = data[STORAGE_KEY_HISTORY] ?? {}
    forgetTab(privateWindows, windowId, tabId)
    forgetTab(windows, windowId, tabId)
    delete times[tabId]
    const frequency = data.fts_frequency ?? {}
    delete frequency[tabId]
    await storage.set({
      [STORAGE_KEY_TOGGLE]: windows,
      [STORAGE_KEY_HISTORY]: times,
      fts_frequency: frequency,
    })
  }),
)

browser.tabs.onDetached.addListener((tabId, { oldWindowId }) =>
  enqueue(async () => {
    const windows = await readWindows()
    forgetTab(privateWindows, oldWindowId, tabId)
    forgetTab(windows, oldWindowId, tabId)
    await saveWindows(windows)
  }),
)

browser.commands.onCommand.addListener((command) => {
  if (command !== CMD_QUICK_SWITCH) return
  return enqueue(async () => {
    const { id, incognito } = await browser.windows.getLastFocused()
    const windows = incognito ? privateWindows : await readWindows()
    // The browser may activate a replacement before or after reporting the
    // closure. Check the live active flag rather than assuming index zero.
    const candidates = windows[id]
    if (!candidates) return
    for (const tabId of candidates) {
      const tab = await browser.tabs.get(tabId).catch(() => null)
      if (tab?.windowId === id && !!tab.incognito === !!incognito) {
        if (tab.active) continue
        try {
          await browser.tabs.update(tabId, { active: true })
          break
        } catch (error) {
          // A tab can close or move between get and update. Fail other errors
          // instead of unexpectedly switching to a different open tab.
          const live = await browser.tabs.get(tabId).catch(() => null)
          if (live?.windowId === id) throw error
        }
      }
      forgetTab(windows, id, tabId)
    }
    if (!incognito && windows[id] !== candidates) await saveWindows(windows)
  })
})
