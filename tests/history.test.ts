import { expect, it, vi } from 'vitest'
import {
  forgetTab,
  historyQueue,
  recentAccess,
  recordActivation,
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
    1: { current: 12, previous: 11 },
    2: { current: 20, previous: null },
  })
  await historyQueue(failure)(async () => recordActivation(storage, 1, 11))
  expect(storage[1]).toEqual({ current: 11, previous: 12 })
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

it('clears only the closed or detached tab in its own window', () => {
  const windows = {
    1: { current: 11, previous: 10 },
    2: { current: 13, previous: 12 },
  }
  forgetTab(windows, 1, 10)
  forgetTab(windows, 3, 13)
  expect(windows).toEqual({
    1: { current: 11, previous: null },
    2: { current: 13, previous: 12 },
  })
  forgetTab(windows, 2, 13)
  expect(windows[2]).toEqual({ current: null, previous: 12 })
})

it('reads existing timestamps and prunes data at seven days without mutating storage', () => {
  const week = 7 * 24 * 60 * 60 * 1000
  const saved = { 1: 1, 2: 2 }
  expect(recentAccess(saved, week + 1)).toEqual({ 2: 2 })
  expect(saved[1]).toBe(1)
  expect(recentAccess()).toEqual({})
})
