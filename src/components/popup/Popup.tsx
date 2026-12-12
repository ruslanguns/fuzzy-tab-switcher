import { type ReadonlySignal, type Signal, useSignal } from '@preact/signals'
import type { ComponentProps, JSX } from 'preact'
import { useEffect } from 'preact/hooks'
import { matchesShortcut } from '../../core/shortcuts'
import { useNavigation } from '../../hooks/useNavigation'
import type { usePreferences } from '../../hooks/usePreferences'
import type { useTabs } from '../../hooks/useTabs'
import { t } from '../../i18n'
import { CommandHelp } from './CommandHelp'
import { Search } from './Search'
import { Settings } from './Settings'
import { TabList } from './TabList'

type SettingsProps = ComponentProps<typeof Settings>
type Results = ReturnType<typeof useTabs>['filteredResults']['value']
type PopupProps = {
  query: Signal<string>
  shortcuts: ReadonlySignal<SettingsProps['shortcuts']>
  settings: ReturnType<typeof usePreferences>
  tabs: Pick<
    ReturnType<typeof useTabs>,
    'filteredResults' | 'failed' | 'isLoading'
  >
  onActivate: (item: Results[number]) => void | Promise<void>
  onClose: () => void
  onRetry: () => void
  onManageShortcuts: SettingsProps['onManageShortcuts']
  initialPage?: SettingsProps['initialPage']
}

export function Popup({
  query,
  shortcuts,
  settings: { preferences, status, change },
  tabs: { filteredResults, isLoading, failed },
  onActivate,
  onClose,
  onRetry,
  onManageShortcuts,
  initialPage,
}: PopupProps) {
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
    useNavigation(filteredResults, switchTab)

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
        else onClose()
      }
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [onClose, shortcuts, settingsOpen])

  const onKeyDown = (event: KeyboardEvent) => {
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
        initialPage={initialPage}
        onManageShortcuts={onManageShortcuts}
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
        onInput={(e: JSX.TargetedInputEvent<HTMLInputElement>) => {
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
