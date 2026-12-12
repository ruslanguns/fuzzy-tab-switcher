export function safeAddress(url?: string) {
  if (!url || !/^https?:\/\//i.test(url)) return
  try {
    const parsed = new URL(url)
    if (!parsed.username && !parsed.password) return url
  } catch {
    return
  }
}

export function addressKey(url: string | undefined, ignoreTracking = false) {
  const address = safeAddress(url)
  if (!address || !ignoreTracking) return address
  // Preserve fragments and the encoding and order of all other parameters.
  const hash = address.indexOf('#')
  const base = hash < 0 ? address : address.slice(0, hash)
  const question = base.indexOf('?')
  if (question < 0) return address
  const parts = base
    .slice(question + 1)
    .split('&')
    .filter((pair) => !/^(utm_[^=]*|gclid|fbclid|msclkid)(=|$)/i.test(pair))
  return (
    base.slice(0, question) +
    (parts.length ? `?${parts.join('&')}` : '') +
    address.slice(base.length)
  )
}

export function duplicateGroups<
  T extends { url?: string; incognito?: boolean; cookieStoreId?: string },
>(tabs: T[], ignoreTracking = false) {
  const groups = new Map<string, T[]>()
  for (const tab of tabs) {
    const url = addressKey(tab.url, ignoreTracking)
    if (!url) continue
    const key = JSON.stringify([!!tab.incognito, tab.cookieStoreId, url])
    const group = groups.get(key)
    if (group) group.push(tab)
    else groups.set(key, [tab])
  }
  return [...groups.values()].filter((group) => group.length > 1)
}

export function cleanupPlan<
  T extends { url?: string; pinned?: boolean; lastAccessed?: number },
>(results: { tab: T; lastAccess: number }[], ignoreTracking: boolean) {
  const times = new Map(
    results.map((item) => [
      item.tab,
      Math.max(item.lastAccess, item.tab.lastAccessed ?? 0),
    ]),
  )
  return duplicateGroups(
    results.map((item) => item.tab),
    ignoreTracking,
  )
    .map((group) => {
      const sorted = group.sort(
        (a, b) => (times.get(b) ?? 0) - (times.get(a) ?? 0),
      )
      return {
        keep: sorted.filter((tab, i) => !i || tab.pinned),
        remove: sorted.filter((tab, i) => i && !tab.pinned),
      }
    })
    .filter((plan) => plan.remove.length)
}
