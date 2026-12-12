import { useSignal } from '@preact/signals'
import { useEffect } from 'preact/hooks'
import browser from 'webextension-polyfill'
import { matchesShortcut } from '../../core/shortcuts'
import { useHistory } from '../../hooks/useHistory'
import { useNavigation } from '../../hooks/useNavigation'
import { usePreferences } from '../../hooks/usePreferences'
import { useShortcuts } from '../../hooks/useShortcuts'
import { useTabs } from '../../hooks/useTabs'
import { t } from '../../i18n'
import { CommandHelp } from './CommandHelp'
import { Search } from './Search'
import { Settings } from './Settings'
import { TabList } from './TabList'

export function App() {
  const query = useSignal('')
  const shortcuts = useShortcuts()
  const switchFailed = useSignal(false)
  const history = useHistory()
  const { preferences, status, change } = usePreferences()
  const settingsOpen = useSignal(false)

  const { filteredResults, isLoading, failed, currentWindowId } = useTabs(
    query,
    history,
    preferences,
  )

  const switchTab = async (item) => {
    if (!item) return
    const { tab } = item

    try {
      await browser.tabs.update(tab.id, { active: true })
      if (tab.windowId !== currentWindowId.value) {
        await browser.windows.update(tab.windowId, { focused: true })
      }
      window.close()
    } catch {
      switchFailed.value = true
    }
  }

  const { selectedIndex, selectIndex, resetSelection, handleKeyDown } =
    useNavigation(filteredResults, switchTab)

  useEffect(() => {
    const close = (event) => {
      if (event.isComposing || event.defaultPrevented) return
      if (
        event.key === 'Escape' ||
        matchesShortcut(event, shortcuts.value.toggle)
      ) {
        event.preventDefault()
        if (event.key === 'Escape' && settingsOpen.value)
          settingsOpen.value = false
        else window.close()
      }
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])

  const onKeyDown = (event) => {
    if (event.key === 'Tab' && !preferences.value.tabNavigation) return
    if (!event.isComposing && !event.defaultPrevented) handleKeyDown(event)
  }

  if (isLoading.value || status.value === 'loading') {
    return <output class='p-4 text-muted-foreground'>{t('loading')}</output>
  }
  if (failed.value || status.value === 'readError') {
    return (
      <div role='alert' class='p-4'>
        {t(failed.value ? 'loadError' : 'readError')}{' '}
        <button
          type='button'
          class='underline'
          onClick={() => window.location.reload()}
        >
          {t('retry')}
        </button>
      </div>
    )
  }
  if (settingsOpen.value)
    return (
      <Settings
        preferences={preferences.value}
        change={change}
        status={status.value}
        shortcuts={shortcuts.value}
        onBack={() => {
          settingsOpen.value = false
        }}
      />
    )
  const results = filteredResults.value
  const selected = results[selectedIndex.value]
  return (
    <main class='flex max-h-[600px] w-[500px] max-w-full flex-col bg-background font-sans text-foreground antialiased'>
      <Search
        value={query.value}
        count={results.length}
        activeId={selected ? `tab-${selected.tab.id}` : undefined}
        onInput={(e) => {
          resetSelection()
          switchFailed.value = false
          query.value = e.currentTarget.value
        }}
        onKeyDown={onKeyDown}
      />
      {switchFailed.value && (
        <div class='px-3 py-1 text-sm' role='alert'>
          {t('switchError')}
        </div>
      )}
      <TabList
        results={results}
        preferences={preferences.value}
        selectedIndex={selectedIndex.value}
        onSelect={switchTab}
        onHover={selectIndex}
      />
      <CommandHelp
        shortcuts={shortcuts.value}
        showShortcuts={preferences.value.showShortcuts}
        onSettings={() => {
          settingsOpen.value = true
        }}
      />
    </main>
  )
}
