import { describe, expect, it } from 'vitest'
import { filters } from '../src/core/actions'
import { defaults } from '../src/core/preferences'
import {
  matchChoices,
  palettePrompt,
  splitQuery,
  toggleFilter,
  withFilters,
} from '../src/core/query'
import { prepareTab } from '../src/core/search'
import { countFilters, findTabs } from '../src/core/tabList'

describe('keyboard palette', () => {
  it('recognizes prompts at word boundaries without hijacking URLs or direct queries', () => {
    expect(palettePrompt('project :so')).toEqual({
      mode: 'filters',
      base: 'project',
      term: 'so',
    })
    expect(palettePrompt('>pin')).toEqual({
      mode: 'actions',
      base: '',
      term: 'pin',
    })
    for (const text of [
      'https://docs.test/:audio',
      'localhost:3000',
      'docs :audio',
      ':web :audio',
      ':history docs :',
    ]) {
      expect(palettePrompt(text)).toBeUndefined()
    }
  })
  it('keeps literal search text and replaces mutually exclusive windows', () => {
    expect(splitQuery(':here foo :other !x :AUDIO :audio')).toEqual({
      active: ['other', 'audio'],
      text: 'foo !x',
    })
    expect(splitQuery('docs :pinned').text).toBe('docs')
    for (const text of [
      ':web docs :pinned',
      ':unknown',
      'https://docs.test/:audio',
    ]) {
      expect(splitQuery(text)).toEqual({ text, active: [] })
    }
    expect(toggleFilter(['audio', 'other'], 'here')).toEqual(['audio', 'here'])
    expect(toggleFilter(['audio', 'other'], 'audio')).toEqual(['other'])
  })
  it('prefers translated names and supports accent-free words and old tokens', () => {
    const choices = [
      { label: 'Silenciada', description: 'Sin sonido' },
      { label: 'Con sonido', keywords: 'audio' },
      { label: 'Configuración' },
    ]
    expect(matchChoices(choices, 'sonido')[0]).toBe(choices[1])
    expect(matchChoices(choices, ':audio')).toEqual([choices[1]])
    expect(matchChoices(choices, 'configuracion')).toEqual([choices[2]])
  })
  it('previews the actual result count for additions, removals and window replacements', () => {
    const tabs = [
      {
        id: 1,
        index: 0,
        windowId: 1,
        url: 'https://demo.test/',
        title: 'Project',
        pinned: true,
      },
      {
        id: 2,
        index: 0,
        windowId: 2,
        url: 'https://demo.test/',
        title: 'Board',
        audible: true,
      },
      {
        id: 3,
        index: 1,
        windowId: 2,
        url: 'https://demo.test/doc',
        title: 'Project',
        audible: true,
      },
    ].map(prepareTab)
    const times = { 1: 1, 2: 2 }
    for (const query of [
      'project :here',
      ':audio :other',
      ':duplicates',
      '',
      ':recent !board',
    ]) {
      const counts = countFilters(tabs, query, times, defaults, 1)
      const { active, text } = splitQuery(query)
      for (const key of filters) {
        const next = withFilters(text, toggleFilter(active, key))
        expect(counts[key], next).toBe(
          findTabs(tabs, next, times, defaults, 1).length,
        )
      }
    }
    expect(
      countFilters(tabs, 'project :here', times, defaults, 1).duplicates,
    ).toBe(1)
  })
})
