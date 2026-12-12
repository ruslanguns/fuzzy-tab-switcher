import { expect, it } from 'vitest'
import { prepareTab } from '../src/core/search'
import { moveTab, removeTab, upsertTab } from '../src/core/tabList'

const tabs = [
  { id: 1, windowId: 1, index: 0, title: 'One' },
  { id: 2, windowId: 1, index: 1, title: 'Two' },
  { id: 3, windowId: 2, index: 0, title: 'Three' },
].map(prepareTab)

it('reindexes only the changed tab and keeps browser order', () => {
  const updated = upsertTab(tabs, { ...tabs[1].tab, title: 'Changed' })
  expect(updated[1].title.lower).toBe('changed')
  expect(updated[0]).toBe(tabs[0])
  expect(updated[2]).toBe(tabs[2])
  expect(tabs[1].title.lower).toBe('two')
})

it('handles inserts, moves and removals in a window without duplicates', () => {
  const tab = { id: 4, windowId: 1, index: 1, title: 'Inserted' }
  const inserted = upsertTab(upsertTab(tabs, tab), tab)
  expect(inserted.map((item) => item.tab.id)).toEqual([1, 4, 2, 3])
  const moved = moveTab(inserted, 1, 2)
  expect(moved.map((item) => item.tab.id)).toEqual([4, 2, 1, 3])
  expect(removeTab(moved, 4).map((item) => item.tab.id)).toEqual([2, 1, 3])
})
