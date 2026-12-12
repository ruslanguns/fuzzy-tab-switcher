import { type ReadonlySignal, type Signal, useSignal } from '@preact/signals'
import type { ComponentProps } from 'preact'
import { useEffect } from 'preact/hooks'
import { filters, supportedFilter } from '../../core/actions'
import type { Services } from '../../core/library'
import { matchesShortcut } from '../../core/shortcuts'
import { useNavigation } from '../../hooks/useNavigation'
import type { usePreferences } from '../../hooks/usePreferences'
import type { useTabs } from '../../hooks/useTabs'
import { t } from '../../i18n'
import { CommandHelp } from './CommandHelp'
import { Search } from './Search'
import { Settings } from './Settings'
import { TabList } from './TabList'
import { type PopupTabs, useTabActions } from './useTabActions'

type SettingsProps = ComponentProps<typeof Settings>
type Results = ReturnType<typeof useTabs>['filteredResults']['value']
type PopupProps = {
  query: Signal<string>
  shortcuts: ReadonlySignal<SettingsProps['shortcuts']>
  settings: ReturnType<typeof usePreferences>
  tabs: PopupTabs
  services: Services
  onActivate: (item: Results[number]) => void | Promise<void>
  onClose: () => void
  onRetry: () => void
  shortcutControls: SettingsProps['shortcutControls']
  initialPage?: SettingsProps['initialPage']
}

export function Popup({
  query,
  shortcuts,
  settings: { preferences, status, change },
  tabs,
  services,
  onActivate,
  onClose,
  onRetry,
  shortcutControls,
  initialPage,
}: PopupProps) {
  const { filteredResults, isLoading, failed } = tabs
  const settingsPage = useSignal(initialPage)
  const switchFailed = useSignal(false)
  const switchTab = async (item: Results[number]) => {
    try {
      await onActivate(item)
    } catch {
      switchFailed.value = true
    }
  }
  const settingsOpen = useSignal(Boolean(initialPage))
  const { selectedIndex, selectIndex, resetSelection, handleKeyDown } =
    useNavigation(filteredResults, switchTab, preferences.value.wrapNavigation)
  const tools = useTabActions({
    tabs,
    services,
    preferences: preferences.value,
    mac: shortcutControls.mac,
    query,
    selectedIndex,
    selectIndex,
    resetSelection,
    settings: () => {
      settingsPage.value = 'searchPrefs'
      settingsOpen.value = true
    },
  })

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.isComposing || event.defaultPrevented) return
      if (
        event.key === 'Escape' ||
        matchesShortcut(event, shortcuts.value.toggle)
      ) {
        event.preventDefault()
        if (event.key === 'Escape' && settingsOpen.value)
          settingsOpen.value = false
        else if (event.key !== 'Escape' || !tools.escape()) onClose()
      }
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [onClose, shortcuts, settingsOpen])

  const onKeyDown = (event: KeyboardEvent) => {
    if (tools.keyDown(event)) return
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
        <button type='button' class='underline' onClick={onRetry}>
          {t('retry')}
        </button>
      </div>
    )
  }
  if (settingsOpen.value)
    return (
      <Settings
        filters={filters.filter((key) =>
          supportedFilter(key, tabs.localTabs.value, preferences.value.scope),
        )}
        initialPage={settingsPage.value}
        shortcutControls={shortcutControls}
        preferences={preferences.value}
        change={change}
        status={status.value}
        shortcuts={shortcuts.value}
        onBack={() => {
          settingsOpen.value = false
        }}
      />
    )
  if (tools.panel) return tools.panel
  const results = tools.source ? [] : filteredResults.value
  const selected = results[selectedIndex.value]
  return (
    <main class='flex max-h-[600px] w-[500px] max-w-full flex-col bg-background font-sans text-foreground antialiased'>
      <Search
        source={tools.source?.source}
        value={query.value}
        count={results.length}
        activeId={selected ? `tab-${selected.tab.id}` : undefined}
        onInput={(e: Event & { currentTarget: HTMLInputElement }) => {
          resetSelection()
          switchFailed.value = false
          tools.editing()
          query.value = e.currentTarget.value
        }}
        onKeyDown={onKeyDown}
      />
      {switchFailed.value && (
        <div class='px-3 py-1 text-sm' role='alert'>
          {t('switchError')}
        </div>
      )}
      {tools.message.value && (
        <output class='px-4 py-1 text-xs'>{t(tools.message.value)}</output>
      )}
      {tools.source && (
        <button
          type='button'
          class='bg-selection px-4 py-2 text-start text-sm text-match'
          onClick={() => tools.invoke('sources')}
        >
          {t(tools.source.source)} · {t('select')} ↵
        </button>
      )}
      <TabList
        source={tools.source?.source}
        marked={tools.marked}
        onMark={tools.mark}
        results={results}
        preferences={preferences.value}
        selectedIndex={selectedIndex.value}
        onSelect={switchTab}
        onHover={selectIndex}
      />
      <CommandHelp
        onActions={() => tools.invoke('actions')}
        marked={tools.markedCount}
        shortcuts={shortcuts.value}
        showShortcuts={preferences.value.showShortcuts}
        onSettings={() => {
          settingsPage.value = undefined
          settingsOpen.value = true
        }}
      />
    </main>
  )
}
