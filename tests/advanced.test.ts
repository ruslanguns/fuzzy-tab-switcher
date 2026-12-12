import { describe, expect, it } from 'vitest'
import { addressKey, cleanupPlan, duplicateGroups } from '../src/core/addresses'
import { addresses, sourceQuery, webUrl } from '../src/core/library'
import { defaults, loadPreferences } from '../src/core/preferences'
import { prepareTab, searchTabs } from '../src/core/search'
import { findTabs } from '../src/core/tabList'

const tabs = [
  {
    id: 1,
    title: 'Pull 45 · Cafe\u0301 🐱',
    windowId: 1,
    index: 0,
    url: 'https://github.com/app',
    pinned: true,
  },
  {
    id: 2,
    title: 'Issues 45',
    windowId: 2,
    index: 0,
    url: 'https://github.com/app',
    audible: true,
    mutedInfo: { muted: true },
  },
  {
    id: 3,
    title: 'Pull 45',
    windowId: 2,
    index: 1,
    url: 'https://gitlab.com/app',
    discarded: true,
  },
].map(prepareTab)
const find = (query: string, prefs = defaults) =>
  findTabs(tabs, query, { 1: 10, 2: 20 }, prefs, 1, { 1: 3, 2: 1 }).map(
    (item) => item.tab.id,
  )

describe('composable search', () => {
  it('combines fields and exclusions, with stable offsets into original text', () => {
    expect(find('45 GITHUB !issues')).toEqual([1])
    expect(find('app 45 :here')).toEqual([1])
    expect(find('git 45 !café')).toEqual([3, 2])
    const result = searchTabs(tabs, '🐱 café pull', {})[0]
    expect(
      result.titleMatch?.matches
        .map((index) => result.tab.title[index])
        .join(''),
    ).toBe('PullCafe\u0301🐱')
    expect(
      find('go 45 !issues', {
        ...defaults,
        aliases: [{ name: 'go', domain: 'github.com' }],
      }),
    ).toEqual([1])
  })
  it('limits corrections and prioritises exact results', () => {
    expect(find('githbu')).toEqual([2, 1])
    expect(find('githbu', { ...defaults, typos: false })).toEqual([])
    expect(find('46')).toEqual([])
    expect(find('gzt')).toEqual([])
    expect(find('gixxub')).toEqual([])
    expect(
      searchTabs(
        [
          prepareTab({ id: 1, title: 'gitub' }),
          prepareTab({ id: 2, title: 'github' }),
        ],
        'gitub',
        { 2: 200 },
        { typos: true, ranking: 'recent' },
      )[0].tab.id,
    ).toBe(1)
  })
  it('combines state, window, recent and duplicate filters', () => {
    expect(find(':audio :other :muted :duplicates')).toEqual([2])
    expect(find(':sleeping :other')).toEqual([3])
    expect(find(':pinned :duplicates')).toEqual([1])
    expect(find(':recent')).toEqual([2, 1])
    expect(find(':recent', { ...defaults, recentScope: 'current' })).toEqual([
      1,
    ])
    expect(find(':audio :here')).toEqual([])
    expect(find('45', { ...defaults, ranking: 'frequent' })).toEqual([1, 2, 3])
    expect(find('45', { ...defaults, ranking: 'recent' })).toEqual([2, 1, 3])
  })
  it('validates bindings, filter names and engines on load', () => {
    const prefs = loadPreferences({
      fts_preferences: {
        bindings: { copyUrl: 'Ctrl+Space' },
        initialFilters: ['here', 'here', 'invalid'],
        engine: 'another',
      },
    })
    expect(prefs.bindings).toEqual(defaults.bindings)
    expect(prefs.initialFilters).toEqual(['here'])
    expect(prefs.engine).toBe('off')
  })
})

describe('safe tab operations', () => {
  it('protects the newest copy and every pinned copy even in browser order', () => {
    const items = [
      ...tabs,
      prepareTab({ ...tabs[0].tab, id: 4, pinned: false }),
    ]
    const results = findTabs(
      items,
      '',
      { 2: 200, 4: 90 },
      { ...defaults, order: 'browser' },
    )
    const [plan] = cleanupPlan(results, false)
    expect(plan.keep.map((t) => t.id)).toEqual([2, 1])
    expect(plan.remove.map((t) => t.id)).toEqual([4])
  })
  it('only drops known tracking parameters with explicit opt-in', () => {
    const url = 'https://a.test/p?utm_source=news&x=%20&gclid=y#part'
    expect(addressKey(url)).toBe(url)
    expect(addressKey(url, true)).toBe('https://a.test/p?x=%20#part')
    expect(
      duplicateGroups([
        { url },
        { url, incognito: true },
        { url, cookieStoreId: 'work' },
      ]),
    ).toEqual([])
  })
  it('excludes private tabs, credentials, other windows and non-web URLs', () => {
    const sample = { index: 0, windowId: 1, url: 'https://a.test/' }
    expect(
      addresses(
        [
          sample,
          sample,
          { ...sample, url: 'file:///etc' },
          { ...sample, url: 'javascript:alert()' },
          { ...sample, url: 'https://user:pass@a.test/' },
          { ...sample, windowId: 2, url: 'https://b.test/' },
          { ...sample, incognito: true, url: 'https://secret.test/' },
        ],
        1,
      ),
    ).toEqual([sample.url])
  })
  it('requires an explicit source and encodes a web query as one parameter', () => {
    expect(sourceQuery('normal :web')).toBeUndefined()
    expect(sourceQuery(':closed design')).toEqual({
      source: 'sessions',
      text: 'design',
    })
    expect(webUrl('off', 'test')).toBeUndefined()
    expect(webUrl('google', '   ')).toBeUndefined()
    expect(webUrl('duckduckgo', 'x & café')).toBe(
      'https://duckduckgo.com/?q=x%20%26%20caf%C3%A9',
    )
  })
})
