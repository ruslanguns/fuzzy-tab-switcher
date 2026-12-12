export const filters = [
  'audio',
  'muted',
  'pinned',
  'here',
  'other',
  'recent',
  'sleeping',
  'duplicates',
] as const
export type Filter = (typeof filters)[number]

export const bindings = {
  actions: 'Ctrl+Period',
  markTab: 'Ctrl+Space',
  nextRecent: 'Ctrl+Down',
  previousRecent: 'Ctrl+Up',
  copyUrl: '',
  pinTab: '',
  muteTab: '',
  duplicateTab: '',
  moveTo: '',
  closeTabs: '',
  cleanDuplicates: '',
  workspaces: '',
  sources: '',
}
export type Action = keyof typeof bindings
export const actions = Object.keys(bindings) as Action[]

export function loadBindings(input: unknown) {
  const result = { ...bindings }
  if (!input || typeof input !== 'object') return result
  for (const key of actions) {
    const value = (input as Record<string, unknown>)[key]
    if (
      typeof value === 'string' &&
      (!value ||
        /^(Ctrl|Alt|Command)(\+Shift)?\+([A-Z0-9]|Space|Period|Up|Down)$/.test(
          value,
        ))
    )
      result[key] = value
  }
  const assigned = Object.values(result).filter(Boolean)
  return new Set(assigned).size === assigned.length ? result : { ...bindings }
}

export function supportedFilter(
  key: Filter,
  items: import('./tabList').TabList,
  scope: string,
) {
  const property = {
    sleeping: 'discarded',
    muted: 'mutedInfo',
    audio: 'audible',
    pinned: 'pinned',
  } as const
  if (key === 'other') return scope === 'all'
  if (
    key === 'sleeping' ||
    key === 'muted' ||
    key === 'audio' ||
    key === 'pinned'
  )
    return items.some(({ tab }) => tab[property[key]] !== undefined)
  return true
}
