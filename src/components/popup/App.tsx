import { useSignal } from '@preact/signals'
import browser from 'webextension-polyfill'
import { useHistory } from '../../hooks/useHistory'
import { usePreferences } from '../../hooks/usePreferences'
import { openShortcutSettings, useShortcuts } from '../../hooks/useShortcuts'
import { useTabs } from '../../hooks/useTabs'
import { Popup } from './Popup'

export function App() {
  const query = useSignal('')
  const shortcuts = useShortcuts()
  const history = useHistory()
  const settings = usePreferences()
  const tabs = useTabs(query, history, settings.preferences)

  return (
    <Popup
      query={query}
      shortcuts={shortcuts}
      settings={settings}
      tabs={tabs}
      onActivate={async ({ tab }) => {
        if (tab.id === undefined) throw new Error('Missing tab ID')
        await browser.tabs.update(tab.id, { active: true })
        if (
          tab.windowId !== undefined &&
          tab.windowId !== tabs.currentWindowId.value
        ) {
          await browser.windows.update(tab.windowId, { focused: true })
        }
        window.close()
      }}
      onClose={() => window.close()}
      onRetry={() => window.location.reload()}
      onManageShortcuts={openShortcutSettings}
    />
  )
}
