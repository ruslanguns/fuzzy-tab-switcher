import { useComputed, useSignal } from '@preact/signals'
import type { Meta } from '@storybook/preact-vite'
import type { ComponentProps } from 'preact'
import { useLayoutEffect, useMemo } from 'preact/hooks'
import { applyAppearance } from '../src/appearance'
import { Popup } from '../src/components/popup/Popup'
import { defaults, type Preferences } from '../src/core/preferences'
import { parseShortcut } from '../src/core/shortcuts'
import { countFilters, filterTabs, findTabs } from '../src/core/tabList'
import { shortcuts, tabs } from './fixtures'
import { demoServices } from './services'

type Scenario = {
  count: number
  search: string
  compact: boolean
  mac: boolean
  page?: ComponentProps<typeof Popup>['initialPage']
  state: 'ready' | 'loading' | 'loadError' | 'saveError'
}

function Demo({
  count,
  search,
  compact,
  mac,
  page,
  state,
  theme,
  language,
}: Scenario & Pick<Preferences, 'theme' | 'language'>) {
  const items = useSignal(tabs(count))
  const preferences = useSignal<Preferences>({
    ...defaults,
    compact,
    aliases: [{ name: 'docs', domain: 'docs.test' }],
  })
  const query = useSignal(search)
  const bindings = useSignal(shortcuts(mac))
  const status = useSignal<
    ComponentProps<typeof Popup>['settings']['status']['value']
  >(state === 'saveError' ? 'saveError' : 'ready')
  const loading = useSignal(state === 'loading')
  const failed = useSignal(state === 'loadError')
  const feedback = useSignal('')
  const services = useMemo(
    () => demoServices(items, feedback),
    [items, feedback],
  )
  const currentWindowId = useSignal<number | undefined>(1)
  const privateWindow = useSignal(false)
  const visibleTabs = useComputed(() =>
    filterTabs(items.value, preferences.value, 1),
  )
  const times = { 3: 3, 1: 2, 2: 1 }
  const filterCounts = useComputed(() =>
    countFilters(visibleTabs.value, query.value, times, preferences.value, 1),
  )
  const results = useComputed(() => {
    const prefs = preferences.value
    return findTabs(visibleTabs.value, query.value, times, prefs, 1)
  })
  const prefs = preferences.value
  const locale = prefs.language === 'auto' ? language : prefs.language
  const mode = prefs.theme === 'system' ? theme : prefs.theme
  useLayoutEffect(
    () => applyAppearance({ theme: mode, language: locale }),
    [mode, locale],
  )
  return (
    <div class='specimen'>
      <Popup
        query={query}
        shortcuts={bindings}
        settings={{
          preferences,
          status,
          change(patch) {
            preferences.value = { ...preferences.value, ...patch }
            status.value = 'saved'
          },
        }}
        services={services}
        tabs={{
          localTabs: items,
          visibleTabs,
          privateWindow,
          currentWindowId,
          filteredResults: results,
          filterCounts,
          isLoading: loading,
          failed,
        }}
        onActivate={({ tab }) => {
          feedback.value =
            (locale === 'es' ? 'Simulación · Abrir ' : 'Demo · Open ') + tab.url
        }}
        onClose={() => {
          feedback.value =
            locale === 'es' ? 'Simulación · Cerrar' : 'Demo · Close'
        }}
        onRetry={() => {
          failed.value = false
        }}
        shortcutControls={{
          mac,
          demo: true,
          save: async (name, shortcut) => {
            bindings.value = {
              ...bindings.value,
              [name]: parseShortcut(shortcut, mac),
            }
          },
        }}
        initialPage={page}
      />
      {feedback.value && (
        <output class='sample' style={{ display: 'block' }}>
          {feedback.value}
        </output>
      )}
    </div>
  )
}

export const screens: Meta<Scenario> = {
  parameters: { screen: true },
  args: { count: 7, search: '', compact: false, mac: false, state: 'ready' },
  argTypes: {
    count: { control: 'select', options: [0, 1, 7, 50, 500] },
    state: {
      control: 'select',
      options: ['ready', 'loading', 'loadError', 'saveError'],
    },
    page: { control: false },
  },
  render: (args, { globals }) => (
    <Demo
      key={JSON.stringify([args, globals.theme, globals.language])}
      {...args}
      theme={globals.theme}
      language={globals.language}
    />
  ),
}
