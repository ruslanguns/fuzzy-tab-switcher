import { afterEach, expect, it, vi } from 'vitest'
import browser from 'webextension-polyfill'
import { openShortcutSettings } from '../src/hooks/useShortcuts'

vi.mock('webextension-polyfill', () => ({
  default: { commands: {}, tabs: { create: vi.fn() } },
}))
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

it('opens the browser shortcut editor when supported', async () => {
  vi.stubGlobal('window', { location: { protocol: 'moz-extension:' } })
  const open = vi.fn().mockResolvedValue(undefined)
  vi.spyOn(browser, 'commands', 'get').mockReturnValue({
    ...browser.commands,
    openShortcutSettings: open,
  })
  expect(await openShortcutSettings()).toBeNull()
  expect(open).toHaveBeenCalledOnce()
  expect(browser.tabs.create).not.toHaveBeenCalled()
})

it('shows manual instructions if a Chromium browser blocks the settings page', async () => {
  vi.stubGlobal('window', { location: { protocol: 'chrome-extension:' } })
  vi.mocked(browser.tabs.create).mockRejectedValueOnce(new Error('blocked'))
  expect(await openShortcutSettings()).toBe('chromiumShortcuts')
  expect(browser.tabs.create).toHaveBeenCalledWith({
    url: 'chrome://extensions/shortcuts',
  })
})

it('offers Safari guidance without opening a Chromium URL', async () => {
  vi.stubGlobal('window', { location: { protocol: 'safari-web-extension:' } })
  expect(await openShortcutSettings()).toBe('safariShortcuts')
  expect(browser.tabs.create).not.toHaveBeenCalled()
})
