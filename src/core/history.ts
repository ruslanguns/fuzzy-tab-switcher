export type AccessTimes = Record<number, number>
export type ToggleHistory = Record<
  number,
  { current: number | null; previous: number | null }
>

const retention = 7 * 24 * 60 * 60 * 1000

export function recentAccess(
  history: AccessTimes = {},
  now = Date.now(),
): AccessTimes {
  return Object.fromEntries(
    Object.entries(history).filter(([, time]) => now - time < retention),
  )
}

export function recordActivation(
  windows: ToggleHistory,
  windowId: number,
  tabId: number,
) {
  const current = windows[windowId]?.current ?? null
  if (current !== tabId)
    windows[windowId] = { current: tabId, previous: current }
}

export function forgetTab(
  windows: ToggleHistory,
  windowId: number,
  tabId: number,
) {
  const pair = windows[windowId]
  if (!pair) return
  if (pair.current === tabId) pair.current = null
  if (pair.previous === tabId) pair.previous = null
}

// Keep each storage read, change and write together, even across windows.
export function historyQueue(onError: (error: unknown) => void) {
  let tail = Promise.resolve()
  return (operation: () => Promise<void>) => {
    tail = tail.then(operation).catch(onError)
    return tail
  }
}
