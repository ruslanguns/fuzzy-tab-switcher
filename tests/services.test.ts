import { beforeEach, expect, it, vi } from 'vitest'
import { services } from '../src/browserServices'

const api = vi.hoisted(() => ({
  runtime: {
    getManifest: () => ({
      optional_permissions: ['history', 'sessions', 'bookmarks'],
    }),
  },
  storage: { local: { get: vi.fn(), set: vi.fn(), remove: vi.fn() } },
  tabs: {
    get: vi.fn(),
    remove: vi.fn(),
    move: vi.fn(),
    create: vi.fn(),
    query: vi.fn(),
  },
  windows: { getCurrent: vi.fn(), create: vi.fn() },
  permissions: { contains: vi.fn(), request: vi.fn(), remove: vi.fn() },
  history: { search: vi.fn() },
  bookmarks: { search: vi.fn() },
  sessions: { getRecentlyClosed: vi.fn(), restore: vi.fn() },
}))
vi.mock('webextension-polyfill', () => ({ default: api }))
const tab = { id: 1, windowId: 2, index: 0, url: 'https://docs.test/' }
beforeEach(() => {
  vi.resetAllMocks()
  api.windows.getCurrent.mockResolvedValue({ incognito: false })
  api.permissions.contains.mockResolvedValue(true)
})
it('cancels the whole batch when a reviewed tab is pinned or the survivor has navigated', async () => {
  const other = { ...tab, id: 2 }
  api.tabs.get
    .mockResolvedValueOnce({ ...tab, pinned: true })
    .mockResolvedValueOnce(other)
  await expect(services.execute('closeTabs', [tab, other])).rejects.toThrow()
  api.tabs.get
    .mockResolvedValueOnce(tab)
    .mockResolvedValueOnce({ ...other, url: 'https://changed.test/' })
  await expect(
    services.execute('closeTabs', [tab], undefined, [other]),
  ).rejects.toThrow()
  expect(api.tabs.remove).not.toHaveBeenCalled()
})
it('moves the first tab into a new window and then moves only the remaining tabs', async () => {
  api.windows.create.mockResolvedValue({ id: 42 })
  await services.execute('moveTo', [tab, { ...tab, id: 2 }])
  expect(api.windows.create).toHaveBeenCalledWith(
    expect.objectContaining({ tabId: 1 }),
  )
  expect(api.tabs.move).toHaveBeenCalledWith([2], { windowId: 42, index: -1 })
})
it('never asks for access from a lookup, including after revocation', async () => {
  api.permissions.contains.mockResolvedValue(false)
  await expect(services.lookup('history', 'x')).rejects.toThrow()
  expect(api.permissions.request).not.toHaveBeenCalled()
  expect(api.history.search).not.toHaveBeenCalled()
  api.permissions.request.mockResolvedValue(false)
  expect(await services.permission('history', true)).toBe(false)
  expect(api.permissions.request).toHaveBeenCalledWith({
    permissions: ['history'],
  })
  expect(await services.permission('bookmarks', false)).toBe(true)
  expect(api.permissions.remove).toHaveBeenCalledWith({
    permissions: ['bookmarks'],
  })
})
it('only returns safe public pages and restores a closed tab by session ID', async () => {
  api.sessions.getRecentlyClosed.mockResolvedValue([
    { tab: { ...tab, sessionId: 'a' } },
    { tab: { ...tab, incognito: true, sessionId: 'b' } },
    { window: {} },
  ])
  const links = await services.lookup('sessions', 'docs')
  expect(links).toHaveLength(1)
  await services.open(links[0])
  expect(api.sessions.restore).toHaveBeenCalledWith('a')
  api.bookmarks.search.mockResolvedValue([
    tab,
    { url: 'javascript:void(0)' },
    { title: 'Folder' },
  ])
  expect(await services.lookup('bookmarks', 'docs')).toHaveLength(1)
  expect(api.tabs.create).not.toHaveBeenCalled()
})
it('keeps private windows out of saved workspaces and optional sources', async () => {
  api.windows.getCurrent.mockResolvedValue({ incognito: true })
  await expect(services.lookup('history', '')).rejects.toThrow()
  await expect(services.load()).rejects.toThrow()
  await expect(
    services.save({ id: 'a', name: 'test', urls: [tab.url] }),
  ).rejects.toThrow()
  await expect(services.restore([tab.url])).rejects.toThrow()
  expect(api.storage.local.get).not.toHaveBeenCalled()
  expect(api.storage.local.set).not.toHaveBeenCalled()
  expect(api.permissions.contains).not.toHaveBeenCalled()
  expect(api.tabs.create).not.toHaveBeenCalled()
})
it('restores each missing public URL once without touching existing tabs', async () => {
  api.tabs.query.mockResolvedValue([tab])
  await services.restore([
    tab.url,
    'file:///private',
    'https://new.test/',
    'https://new.test/',
  ])
  expect(api.tabs.create).toHaveBeenCalledExactlyOnceWith({
    url: 'https://new.test/',
    active: false,
  })
})
