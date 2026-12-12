import { describe, expect, it } from 'vitest'
import { prepareTab, searchTabs } from '../src/core/search'

describe('tab search', () => {
  const items = [
    { id: 1, title: 'GitHub', url: 'https://example.org/' },
    { id: 2, title: 'Home', url: 'https://github.com/org?tab=code#fragment' },
    { id: 3, title: 'GitHub' },
    { id: 4, url: 'invalid url' },
  ].map(prepareTab)
  it('uses recent access then stable browser order for an empty query', () => {
    expect(
      searchTabs(items, '', { 2: 10, 3: 20 }).map((r) => r.tab.id),
    ).toEqual([3, 2, 1, 4])
  })
  it('weights the URL, then uses recency only for equal scores', () => {
    const results = searchTabs(items, 'GIT', { 3: 90 })
    expect(results.map((r) => r.tab.id)).toEqual([2, 3, 1])
    expect(results[0].displayUrl).toBe('github.com/org?tab=code')
    expect(results[0].urlMatch?.matches).toEqual([0, 1, 2])
    expect(results[1].titleMatch?.score).toBeCloseTo(79.97)
  })
  it('returns original indices for separated matches and favours boundaries', () => {
    const [result] = searchTabs(
      [prepareTab({ title: 'alphaxet a-b' })],
      'ab',
      {},
    )
    expect(result.titleMatch?.matches).toEqual([0, 11])
    expect(result.titleMatch?.score).toBeCloseTo(49.9)
  })
  it('prefers consecutive runs and handles repeated letters', () => {
    const [result] = searchTabs(
      [prepareTab({ title: 'e xx eerr' })],
      'errx',
      {},
    )
    expect(result).toBeUndefined()
    expect(searchTabs(items, 'gh', {})[0].urlMatch?.matches).toEqual([0, 3])
    expect(
      searchTabs([prepareTab({ title: 'abxxcabcx' })], 'abbc', {})[0].titleMatch
        ?.matches,
    ).toEqual([0, 1, 6, 7])
  })
  it('handles malformed and missing URLs and ignores fragments', () => {
    expect(searchTabs(items, 'invalid', {})[0].displayUrl).toBe('invalid url')
    expect(searchTabs(items, 'fragment', {})).toEqual([])
    expect(searchTabs([prepareTab({})], 'x', {})).toEqual([])
  })
  it('rejects repeated characters without recursive backtracking', () => {
    expect(
      searchTabs([prepareTab({ title: 'a'.repeat(10000) })], 'aaaz', {}),
    ).toEqual([])
  })
})
