import { useSignal } from '@preact/signals'
import { useEffect, useRef } from 'preact/hooks'
import browser from 'webextension-polyfill'
import { CMD_QUICK_SWITCH } from '../constants'
import {
  type BindingName,
  type Bindings,
  parseShortcut,
  readShortcuts,
  sameShortcut,
} from '../core/shortcuts'

export async function updateShortcut(
  name: BindingName,
  shortcut: string,
  mac: boolean,
) {
  const command = name === 'toggle' ? '_execute_action' : CMD_QUICK_SWITCH
  await browser.commands.update({ name: command, shortcut })
  const bindings = readShortcuts(await browser.commands.getAll(), mac)
  if (!sameShortcut(bindings[name], parseShortcut(shortcut, mac)))
    throw new Error('Unconfirmed shortcut')
  return bindings
}

export function useShortcuts() {
  const shortcuts = useSignal<Bindings>({
    toggle: undefined,
    quickSwitch: undefined,
  })
  const mac = useSignal(false)
  const revision = useRef(0)
  useEffect(() => {
    const platform = browser.runtime.getPlatformInfo?.().catch(() => undefined)
    const refresh = async () => {
      const request = ++revision.current
      const [commands, info] = await Promise.all([
        browser.commands?.getAll?.().catch(() => []),
        platform,
      ])
      if (request === revision.current) {
        mac.value = info?.os === 'mac'
        shortcuts.value = readShortcuts(commands ?? [], mac.value)
      }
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
      revision.current++
      changes?.removeListener(refresh)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  const save = async (name: BindingName, shortcut: string) => {
    const bindings = await updateShortcut(name, shortcut, mac.value)
    revision.current++
    shortcuts.value = bindings
  }
  const safari = browser.runtime.getURL('').startsWith('safari-web-extension:')
  return {
    shortcuts,
    shortcutControls: {
      mac: mac.value,
      save: typeof browser.commands?.update === 'function' ? save : undefined,
      manage:
        safari && !browser.commands?.openShortcutSettings
          ? undefined
          : openShortcutSettings,
    },
  }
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
