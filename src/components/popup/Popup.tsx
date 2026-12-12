import { type ReadonlySignal, type Signal, useSignal } from '@preact/signals'
import type { ComponentProps } from 'preact'
import { useEffect } from 'preact/hooks'
import { filters, supportedFilter } from '../../core/actions'
import type { Services } from '../../core/library'
import { palettePrompt, splitQuery, withFilters } from '../../core/query'
import {
  matchesShortcut,
  parseShortcut,
  settingsShortcut,
} from '../../core/shortcuts'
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
  const mac = shortcutControls.mac
  function openSettings(page?: SettingsProps['initialPage']) {
    settingsPage.value = page
    settingsOpen.value = true
  }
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
    settings: openSettings,
  })

  useEffect(() => {
    const shortcut = settingsShortcut(mac)
    const handlePopupKey = (event: KeyboardEvent) => {
      if (event.isComposing || event.defaultPrevented) return
      if (
        matchesShortcut(event, shortcut) &&
        event.target instanceof Element &&
        event.target.closest('main')
      ) {
        event.preventDefault()
        if (!event.repeat && !settingsOpen.value) openSettings()
        return
      }
      if (
        event.key === 'Escape' ||
        matchesShortcut(event, shortcuts.value.toggle)
      ) {
        event.preventDefault()
        if (event.key === 'Escape' && settingsOpen.value)
          settingsOpen.value = false
        else if (event.key !== 'Escape') onClose()
        else if (!tools.escape()) {
          const { text, active } = splitQuery(query.value)
          if (active.length) {
            query.value = text
            resetSelection()
          } else onClose()
        }
      }
    }
    window.addEventListener('keydown', handlePopupKey)
    return () => window.removeEventListener('keydown', handlePopupKey)
  }, [onClose, shortcuts, settingsOpen, mac])

  const { text, active } = splitQuery(query.value)
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing || tools.keyDown(event))
      return
    const last = active.at(-1)
    if (
      event.key === 'Backspace' &&
      !text &&
      last &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey
    ) {
      event.preventDefault()
      if (!event.repeat) tools.applyFilter(last)
      return
    }
    if (event.key === 'Tab') {
      if (
        preferences.value.tabMode === 'actions' &&
        !event.shiftKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        event.preventDefault()
        if (!event.repeat) tools.showPalette('actions')
        return
      }
      if (preferences.value.tabMode !== 'tabResults') return
    }
    handleKeyDown(event)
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
        value={text}
        active={active}
        tabMode={preferences.value.tabMode}
        showShortcuts={preferences.value.showShortcuts}
        onFilters={() => tools.showPalette('filters')}
        focusFilters={tools.focusFilters}
        remove={tools.applyFilter}
        count={results.length}
        activeId={selected ? `tab-${selected.tab.id}` : undefined}
        onInput={(e: InputEvent & { currentTarget: HTMLInputElement }) => {
          const value = e.currentTarget.value
          const prompt = !e.isComposing && palettePrompt(value)
          switchFailed.value = false
          if (prompt) {
            if (prompt.base !== text.trimEnd()) resetSelection()
            query.value = withFilters(prompt.base, active)
            tools.showPalette(prompt.mode, prompt.term)
            return
          }
          if (value.trimEnd() !== text.trimEnd()) resetSelection()
          tools.editing()
          query.value = withFilters(value, active)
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
        hasFilters={active.length > 0}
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
        actionShortcut={parseShortcut(
          preferences.value.tabMode === 'actions'
            ? 'Tab'
            : preferences.value.bindings.actions,
          shortcutControls.mac,
        )}
        showShortcuts={preferences.value.showShortcuts}
        shortcuts={shortcuts.value}
        settingsShortcut={settingsShortcut(mac)}
        onSettings={() => openSettings()}
      />
    </main>
  )
}
