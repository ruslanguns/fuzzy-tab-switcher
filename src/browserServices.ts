import browser from 'webextension-polyfill'
import { safeAddress } from './core/addresses'
import {
  addresses,
  type Services,
  sources,
  type Workspace,
} from './core/library'
import { prepareTab, searchTabs } from './core/search'
import type { Tab } from './core/tabList'

const prefix = 'fts_space_'
const local = browser.storage.local
function id(tab: Tab) {
  if (tab.id == null) throw new Error('Missing tab')
  return tab.id
}
async function normalWindow() {
  if ((await browser.windows.getCurrent()).incognito)
    throw new Error('Private window')
}

export const services: Services = {
  async execute(action, tabs, destination, keep = []) {
    if (!tabs.length) return
    const ids = tabs.map(id)
    switch (action) {
      case 'copyUrl':
        return navigator.clipboard.writeText(
          tabs.map((tab) => tab.url).join('\n'),
        )
      case 'closeTabs': {
        // The user approved this snapshot. Cancel if a protected or reviewed
        // tab changed while the confirmation screen was open.
        const reviewed = [...tabs, ...keep]
        const fresh = await Promise.all(
          reviewed.map((tab) => browser.tabs.get(id(tab))),
        )
        if (
          fresh.some(
            (tab, i) =>
              tab.url !== reviewed[i].url ||
              tab.windowId !== reviewed[i].windowId ||
              (i < tabs.length && tab.pinned),
          )
        )
          throw new Error('Stale selection')
        return browser.tabs.remove(ids)
      }
      case 'moveTo': {
        const target =
          destination ??
          (
            await browser.windows.create({
              tabId: ids[0],
              incognito: !!tabs[0].incognito,
              focused: false,
            })
          ).id
        if (target == null) throw new Error('Missing window')
        const rest = destination == null ? ids.slice(1) : ids
        if (rest.length)
          await browser.tabs.move(rest, { windowId: target, index: -1 })
        return
      }
      case 'duplicateTab':
        // Dispatch all requests before the first new tab takes focus.
        await Promise.all(ids.map((tabId) => browser.tabs.duplicate(tabId)))
        return
      default: {
        const patch =
          action === 'pinTab'
            ? { pinned: !tabs.every((tab) => tab.pinned) }
            : { muted: !tabs.every((tab) => tab.mutedInfo?.muted) }
        await Promise.all(ids.map((tabId) => browser.tabs.update(tabId, patch)))
      }
    }
  },
  available: sources.filter((source) =>
    browser.runtime.getManifest?.().optional_permissions?.includes(source),
  ),
  async allowed(source) {
    return browser.permissions.contains({ permissions: [source] })
  },
  async permission(source, enable) {
    const options = { permissions: [source] }
    if (enable) return browser.permissions.request(options)
    await browser.permissions.remove(options)
    return !(await services.allowed(source))
  },
  listen(refresh) {
    const event = browser.permissions?.onRemoved
    event?.addListener(refresh)
    return () => event?.removeListener(refresh)
  },
  async lookup(source, query) {
    await normalWindow()
    if (!(await services.allowed(source)))
      throw new Error('Permission required')
    if (source === 'history')
      return (
        await browser.history.search({
          text: query,
          maxResults: 40,
          startTime: Date.now() - 7 * 86400000,
        })
      ).flatMap(({ title, url }) =>
        url && safeAddress(url) ? [{ title, url }] : [],
      )
    if (source === 'bookmarks')
      return (await browser.bookmarks.search(query))
        .flatMap(({ title, url }) =>
          url && safeAddress(url) ? [{ title, url }] : [],
        )
        .slice(0, 40)
    const closed = (await browser.sessions.getRecentlyClosed()).flatMap(
      ({ tab }) =>
        tab?.sessionId && !tab.incognito && tab.url && safeAddress(tab.url)
          ? [
              prepareTab({
                title: tab.title,
                url: tab.url,
                sessionId: tab.sessionId,
              }),
            ]
          : [],
    )
    return searchTabs(closed, query, {}).map(({ tab }) => tab)
  },
  async open(link) {
    await normalWindow()
    if (!safeAddress(link.url)) throw new Error('Invalid address')
    if (link.sessionId) await browser.sessions.restore(link.sessionId)
    else await browser.tabs.create({ url: link.url })
  },
  async load() {
    await normalWindow()
    const data = await local.get(null)
    return Object.entries(data).flatMap(([key, value]) => {
      if (!key.startsWith(prefix)) return []
      const space = value as Workspace
      if (
        !space ||
        key !== prefix + space.id ||
        typeof space.name !== 'string' ||
        !Array.isArray(space.urls)
      )
        return []
      return [
        {
          ...space,
          urls: space.urls.filter(
            (url) => typeof url === 'string' && safeAddress(url),
          ),
        },
      ]
    })
  },
  async save(space) {
    await normalWindow()
    await local.set({ [prefix + space.id]: space })
  },
  async forget(key) {
    await normalWindow()
    await local.remove(prefix + key)
  },
  async restore(urls) {
    await normalWindow()
    const open = new Set(addresses(await browser.tabs.query({})))
    for (const url of new Set(urls))
      if (safeAddress(url) && !open.has(url))
        await browser.tabs.create({ url, active: false })
  },
}
