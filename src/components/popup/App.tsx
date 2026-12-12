import { useSignal } from '@preact/signals'
import { useEffect } from 'preact/hooks'
import browser from 'webextension-polyfill'
import { services } from '../../browserServices'
import { supportedFilter } from '../../core/actions'
import { useHistory } from '../../hooks/useHistory'
import { usePreferences } from '../../hooks/usePreferences'
import { useShortcuts } from '../../hooks/useShortcuts'
import { useTabs } from '../../hooks/useTabs'
import { Popup } from './Popup'

export function App() {
  const query = useSignal('')
  const { shortcuts, shortcutControls } = useShortcuts()
  const history = useHistory()
  const settings = usePreferences()
  const tabs = useTabs(query, history, settings.preferences)
  useEffect(() => {
    if (
      settings.status.value === 'ready' &&
      !tabs.isLoading.value &&
      !query.value
    )
      query.value = settings.preferences.value.initialFilters
        .filter((key) =>
          supportedFilter(
            key,
            tabs.localTabs.value,
            settings.preferences.value.scope,
          ),
        )
        .map((f) => `:${f}`)
        .join(' ')
  }, [settings.status.value, tabs.isLoading.value])

  return (
    <Popup
      services={services}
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
      shortcutControls={shortcutControls}
    />
  )
}
