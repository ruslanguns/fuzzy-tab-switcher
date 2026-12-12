export type AccessTimes = Record<number, number>
// Most recently activated first, with one entry per tab in its window.
export type ToggleHistory = Record<number, number[]>
type LegacyPair = { current: number | null; previous: number | null }

const retention = 7 * 24 * 60 * 60 * 1000

export function recentAccess(
  history: AccessTimes = {},
  now = Date.now(),
): AccessTimes {
  return Object.fromEntries(
    Object.entries(history).filter(([, time]) => now - time < retention),
  )
}

// Migrate the original pair when a window is read. Share the activity log's
// retention policy so missed close events cannot leave IDs indefinitely.
export function restoreHistory(
  stored: Record<number, number[] | LegacyPair> = {},
  times?: AccessTimes,
): ToggleHistory {
  const windows: ToggleHistory = {}
  for (const [key, entry] of Object.entries(stored)) {
    const ids = Array.isArray(entry) ? entry : [entry.current, entry.previous]
    const recent = ids.filter(
      (id): id is number => id != null && (!times || times[id] != null),
    )
    if (recent.length) windows[Number(key)] = recent
  }
  return windows
}

export function recordActivation(
  windows: ToggleHistory,
  windowId: number,
  tabId: number,
) {
  const ids = windows[windowId] ?? []
  if (ids[0] !== tabId)
    windows[windowId] = [tabId, ...ids.filter((id) => id !== tabId)]
}

export function forgetTab(
  windows: ToggleHistory,
  windowId: number,
  tabId: number,
) {
  const ids = windows[windowId]
  if (!ids) return
  const remaining = ids.filter((id) => id !== tabId)
  if (remaining.length) windows[windowId] = remaining
  else delete windows[windowId]
}

// Keep each storage read, change and write together, even across windows.
export function historyQueue(onError: (error: unknown) => void) {
  let tail = Promise.resolve()
  return (operation: () => Promise<void>) => {
    tail = tail.then(operation).catch(onError)
    return tail
  }
}
