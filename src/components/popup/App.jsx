import { useSignal } from '@preact/signals'
import { useEffect } from 'preact/hooks'
import browser from 'webextension-polyfill'
import { CMD_QUICK_SWITCH } from '../../constants'
import { useHistory } from '../../hooks/useHistory'
import { useNavigation } from '../../hooks/useNavigation'
import { useTabs } from '../../hooks/useTabs'
import { useTheme } from '../../hooks/useTheme'
import { t } from '../../i18n'
import { CommandHelp } from './CommandHelp'
import { Search } from './Search'
import { TabList } from './TabList'

const matchesShortcut = (event, shortcut) => {
  if (!shortcut) return false

  const normalizedShortcut = shortcut
    .replace('⌘', 'Command')
    .replace('⌥', 'Alt')
    .replace('⇧', 'Shift')
    .replace('⌃', 'Ctrl')

  const parts = normalizedShortcut.includes('+')
    ? normalizedShortcut.split('+')
    : normalizedShortcut.match(/(Command|Alt|Shift|Ctrl)|./g) || []

  const key = parts[parts.length - 1]?.toLowerCase()
  if (event.key.toLowerCase() !== key) return false

  const modifiers = {
    Command: event.metaKey,
    Alt: event.altKey,
    Shift: event.shiftKey,
    Ctrl: event.ctrlKey,
  }

  return Object.entries(modifiers).every(
    ([mod, isPressed]) => parts.includes(mod) === isPressed,
  )
}

export function App() {
  const query = useSignal('')
  const shortcuts = useSignal({})
  const switchFailed = useSignal(false)
  useEffect(() => {
    let mounted = true
    Promise.all([browser.commands.getAll(), browser.runtime.getPlatformInfo()])
      .then(([commands, info]) => {
        if (!mounted) return
        const find = (name) =>
          commands.find((command) => command.name === name)?.shortcut
        shortcuts.value = {
          toggle: find('_execute_action'),
          quickSwitch: find(CMD_QUICK_SWITCH),
          isMac: info.os === 'mac',
        }
      })
      .catch(() => {
        shortcuts.value = {}
      })
    return () => {
      mounted = false
    }
  }, [])

  const { history, recordAccess } = useHistory()
  const { theme, toggleTheme } = useTheme()

  const { filteredResults, isLoading, failed, currentWindowId } = useTabs(
    query,
    history,
  )

  const switchTab = async (item) => {
    if (!item) return
    const { tab } = item

    try {
      await recordAccess(tab.id)
      if (tab.windowId !== currentWindowId.value) {
        await browser.windows.update(tab.windowId, { focused: true })
      }
      await browser.tabs.update(tab.id, { active: true })
      window.close()
    } catch {
      switchFailed.value = true
    }
  }

  const { selectedIndex, handleKeyDown } = useNavigation(
    filteredResults,
    switchTab,
  )

  const onKeyDown = (e) => {
    if (e.isComposing) return
    if (e.key === 'Escape') {
      window.close()
      return
    }

    if (matchesShortcut(e, shortcuts.value.toggle)) {
      e.preventDefault()
      window.close()
      return
    }

    handleKeyDown(e)
  }

  if (isLoading.value) {
    return <output class='p-4 text-muted-foreground'>{t('loading')}</output>
  }
  if (failed.value) {
    return (
      <div role='alert' class='p-4'>
        {t('loadError')}{' '}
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
  const results = filteredResults.value
  const selected = results[selectedIndex.value]
  return (
    <main class='flex max-h-[600px] w-[500px] max-w-full flex-col bg-background font-sans text-foreground antialiased'>
      <Search
        value={query.value}
        count={results.length}
        activeId={selected ? `tab-${selected.tab.id}` : undefined}
        onInput={(e) => {
          selectedIndex.value = 0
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
        selectedIndex={selectedIndex.value}
        onSelect={switchTab}
        onHover={(idx) => {
          selectedIndex.value = idx
        }}
      />
      <CommandHelp
        shortcuts={shortcuts.value}
        theme={theme.value}
        onToggleTheme={toggleTheme}
      />
    </main>
  )
}
