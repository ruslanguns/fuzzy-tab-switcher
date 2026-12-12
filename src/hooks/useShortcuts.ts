import { useSignal } from '@preact/signals'
import { useEffect } from 'preact/hooks'
import browser from 'webextension-polyfill'
import { readShortcuts } from '../core/shortcuts'

export function useShortcuts() {
  const shortcuts = useSignal<ReturnType<typeof readShortcuts>>({
    toggle: undefined,
    quickSwitch: undefined,
  })
  useEffect(() => {
    let revision = 0
    const platform = browser.runtime.getPlatformInfo?.().catch(() => undefined)
    const refresh = async () => {
      const request = ++revision
      const [commands, info] = await Promise.all([
        browser.commands?.getAll?.().catch(() => []),
        platform,
      ])
      if (request === revision)
        shortcuts.value = readShortcuts(commands ?? [], info?.os === 'mac')
    }
    const changes = browser.commands?.onChanged
    changes?.addListener(refresh)
    const onVisibilityChange = () => {
      if (!document.hidden) refresh()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('focus', refresh)
    refresh()
    return () => {
      revision++
      changes?.removeListener(refresh)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  return shortcuts
}

export async function openShortcutSettings() {
  const protocol = window.location.protocol
  try {
    if (browser.commands?.openShortcutSettings) {
      await browser.commands.openShortcutSettings()
      return null
    }
    if (protocol === 'chrome-extension:') {
      await browser.tabs.create({ url: 'chrome://extensions/shortcuts' })
      return null
    }
  } catch {
    // Some browsers restrict direct links to internal settings pages.
  }
  if (protocol === 'moz-extension:') return 'firefoxShortcuts'
  if (protocol === 'safari-web-extension:') return 'safariShortcuts'
  return 'chromiumShortcuts'
}
