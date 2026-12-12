import { expect, it } from 'vitest'
import { defaults, domainName, loadPreferences } from '../src/core/preferences'
import { prepareTab } from '../src/core/search'
import { filterTabs, findTabs } from '../src/core/tabList'

const tabs = [
  {
    id: 1,
    windowId: 1,
    index: 0,
    title: 'Manual',
    url: 'https://docs.example.org/',
  },
  {
    id: 2,
    windowId: 2,
    index: 0,
    title: 'Manual',
    url: 'https://example.org/',
  },
  {
    id: 3,
    windowId: 1,
    index: 1,
    title: 'Manual',
    url: 'https://notexample.org/example.org',
  },
].map(prepareTab)

it('keeps the previous theme and fills in missing settings', () => {
  expect(loadPreferences({ theme_preference: 'dark' })).toEqual({
    ...defaults,
    theme: 'dark',
  })
  expect(
    loadPreferences({
      fts_preferences: { compact: true, showIcons: false, theme: 'system' },
      theme_preference: 'dark',
    }),
  ).toEqual({ ...defaults, compact: true, showIcons: false })
})
it('ignores malformed saved options independently', () => {
  expect(
    loadPreferences({
      fts_preferences: {
        excluded: [null, 'bad/url', 'example.org'],
        aliases: [{}, null],
        theme: 'neon',
        showUrls: 0,
        order: 'unknown',
      },
    }),
  ).toEqual({ ...defaults, excluded: ['example.org'] })
})
it('normalizes domain rules without accepting a path, wildcard or credentials', () => {
  expect(domainName(' EXAMPLE.org. ')).toBe('example.org')
  expect(domainName('café.test')).toBe('xn--caf-dma.test')
  for (const value of [
    'bad/url',
    'user@host',
    '*.org',
    'a b',
    'bad..host',
    'https://example.org',
  ])
    expect(domainName(value)).toBe('')
})
it('limits the current window before looking up an alias and respects excluded subdomains', () => {
  const prefs = {
    ...defaults,
    scope: 'current' as const,
    aliases: [{ name: 'go', domain: 'example.org' }],
  }
  const visible = filterTabs(tabs, prefs, 1)
  expect(visible.map((item) => item.tab.id)).toEqual([1, 3])
  expect(
    findTabs(visible, ' GO ', {}, prefs).map((item) => item.tab.id),
  ).toEqual([1])
  const excluded = filterTabs(tabs, { ...prefs, excluded: ['example.org'] }, 1)
  expect(excluded.map((item) => item.tab.id)).toEqual([3])
  expect(findTabs(excluded, 'go', {}, prefs)).toEqual([])
})
it('only changes the initial order when configured', () => {
  const history = { 2: 50, 1: 30 }
  const prefs = { ...defaults, order: 'browser' as const }
  expect(findTabs(tabs, '', history, defaults)[0].tab.id).toBe(2)
  expect(findTabs(tabs, '', history, prefs)[0].tab.id).toBe(1)
  expect(findTabs(tabs, 'Manual', history, prefs)[0].tab.id).toBe(2)
})

it('migrates the former action shortcut and preserves tab navigation and custom keys', () => {
  const saved = (value: object) => loadPreferences({ fts_preferences: value })
  expect(
    saved({ bindings: { actions: 'Ctrl+Period' }, tabNavigation: false }),
  ).toMatchObject({ tabMode: 'actions', bindings: { actions: '' } })
  expect(
    saved({ bindings: { actions: 'Ctrl+Period' }, tabNavigation: true }),
  ).toMatchObject({
    tabMode: 'tabResults',
    bindings: { actions: 'Ctrl+Period' },
  })
  expect(saved({ bindings: { actions: 'Alt+J' } })).toMatchObject({
    tabMode: 'tabControls',
    bindings: { actions: 'Alt+J' },
  })
  expect(
    saved({ tabMode: 'actions', bindings: { actions: 'Ctrl+Period' } }).bindings
      .actions,
  ).toBe('Ctrl+Period')
  expect(saved({ tabMode: 'tabControls' }).tabMode).toBe('tabControls')
})
