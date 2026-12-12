import { expect, it, vi } from 'vitest'
import {
  forgetTab,
  historyQueue,
  recentAccess,
  recordActivation,
  restoreHistory,
  type ToggleHistory,
} from '../src/core/history'

it('preserves activation order across overlapping storage operations and a worker restart', async () => {
  let storage: ToggleHistory = {}
  const failure = vi.fn()
  const enqueue = historyQueue(failure)
  const activate = (windowId: number, tabId: number) =>
    enqueue(async () => {
      const snapshot = await Promise.resolve(structuredClone(storage))
      recordActivation(snapshot, windowId, tabId)
      storage = await Promise.resolve(snapshot)
    })
  await Promise.all([
    activate(1, 10),
    activate(1, 11),
    activate(2, 20),
    activate(1, 12),
    activate(1, 12),
  ])
  expect(failure).not.toHaveBeenCalled()
  expect(storage).toEqual({
    1: [12, 11, 10],
    2: [20],
  })
  await historyQueue(failure)(async () => recordActivation(storage, 1, 11))
  expect(storage[1]).toEqual([11, 12, 10])
})

it('processes the next event after a failed storage operation', async () => {
  const failure = vi.fn()
  const enqueue = historyQueue(failure)
  const next = vi.fn(async () => {})
  enqueue(async () => {
    throw new Error('unavailable')
  })
  await enqueue(next)
  expect(failure).toHaveBeenCalledOnce()
  expect(next).toHaveBeenCalledOnce()
})

it('migrates existing pairs, omitting missing and expired entries', () => {
  const input = {
    1: { current: 11, previous: 10 },
    2: { current: null, previous: 12 },
    3: { current: null, previous: null },
    4: [15, 14, 13],
  }
  expect(restoreHistory(input)).toEqual({
    1: [11, 10],
    2: [12],
    4: [15, 14, 13],
  })
  expect(restoreHistory(input, { 11: 10, 15: 20 })).toEqual({
    1: [11],
    4: [15],
  })
})

it('removes closed and detached tabs without losing earlier selections', () => {
  const windows = { 1: [12, 11, 10, 9], 2: [13, 14] }
  forgetTab(windows, 1, 11)
  forgetTab(windows, 1, 10)
  forgetTab(windows, 3, 13)
  expect(windows).toEqual({ 1: [12, 9], 2: [13, 14] })
  forgetTab(windows, 2, 13)
  forgetTab(windows, 2, 14)
  expect(windows).toEqual({ 1: [12, 9] })
})

it.each([true, false])(
  'keeps the previous live tab when removal comes first = %s',
  (removeFirst) => {
    const windows: ToggleHistory = {}
    for (const id of [1, 2, 3, 2, 4]) recordActivation(windows, 1, id)
    expect(windows[1]).toEqual([4, 2, 3, 1])
    if (removeFirst) forgetTab(windows, 1, 4)
    recordActivation(windows, 1, 2)
    if (!removeFirst) forgetTab(windows, 1, 4)
    expect(windows[1]).toEqual([2, 3, 1])
    recordActivation(windows, 1, 3)
    expect(windows[1]).toEqual([3, 2, 1])
  },
)

it('reads existing timestamps and prunes data at seven days without mutating storage', () => {
  const week = 7 * 24 * 60 * 60 * 1000
  const saved = { 1: 1, 2: 2 }
  expect(recentAccess(saved, week + 1)).toEqual({ 2: 2 })
  expect(saved[1]).toBe(1)
  expect(recentAccess()).toEqual({})
})
