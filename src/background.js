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
} from './core/history'

const enqueue = historyQueue((error) =>
  console.error('Tab history update failed', error),
)
const storage = browser.storage.local
const readWindows = async () =>
  (await storage.get(STORAGE_KEY_TOGGLE))[STORAGE_KEY_TOGGLE] ?? {}
const saveWindows = (windows) => storage.set({ [STORAGE_KEY_TOGGLE]: windows })

async function activate(windowId, tabId, now) {
  const data = await storage.get([STORAGE_KEY_HISTORY, STORAGE_KEY_TOGGLE])
  const windows = data[STORAGE_KEY_TOGGLE] ?? {}
  recordActivation(windows, windowId, tabId)
  const times = recentAccess(data[STORAGE_KEY_HISTORY], now)
  times[tabId] = now
  await storage.set({
    [STORAGE_KEY_TOGGLE]: windows,
    [STORAGE_KEY_HISTORY]: times,
  })
}

browser.tabs.onActivated.addListener(({ tabId, windowId }) => {
  const now = Date.now()
  return enqueue(() => activate(windowId, tabId, now))
})

// Focusing a different window can leave its active tab unchanged.
browser.windows.onFocusChanged.addListener((windowId) => {
  if (windowId === browser.windows.WINDOW_ID_NONE) return
  const now = Date.now()
  const active = browser.tabs.query({ windowId, active: true }).catch(() => [])
  return enqueue(async () => {
    const [tab] = await active
    if (tab?.id != null) await activate(windowId, tab.id, now)
  })
})

browser.windows.onRemoved.addListener((windowId) =>
  enqueue(async () => {
    const windows = await readWindows()
    delete windows[windowId]
    await saveWindows(windows)
  }),
)

browser.tabs.onRemoved.addListener((tabId, { windowId }) =>
  enqueue(async () => {
    const data = await storage.get([STORAGE_KEY_HISTORY, STORAGE_KEY_TOGGLE])
    const windows = data[STORAGE_KEY_TOGGLE] ?? {}
    const times = data[STORAGE_KEY_HISTORY] ?? {}
    forgetTab(windows, windowId, tabId)
    delete times[tabId]
    await storage.set({
      [STORAGE_KEY_TOGGLE]: windows,
      [STORAGE_KEY_HISTORY]: times,
    })
  }),
)

browser.tabs.onDetached.addListener((tabId, { oldWindowId }) =>
  enqueue(async () => {
    const windows = await readWindows()
    forgetTab(windows, oldWindowId, tabId)
    await saveWindows(windows)
  }),
)

browser.commands.onCommand.addListener((command) => {
  if (command !== CMD_QUICK_SWITCH) return
  return enqueue(async () => {
    const { id } = await browser.windows.getLastFocused()
    const windows = await readWindows()
    const pair = windows[id]
    if (pair?.previous == null) return
    const previous = await browser.tabs.get(pair.previous).catch(() => null)
    if (previous?.windowId !== id) {
      pair.previous = null
      await saveWindows(windows)
      return
    }
    await browser.tabs.update(previous.id, { active: true })
  })
})
