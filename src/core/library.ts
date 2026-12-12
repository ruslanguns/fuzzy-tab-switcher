import { safeAddress } from './addresses'
import type { Preferences } from './preferences'
import type { Tab } from './tabList'
export const sources = ['bookmarks', 'history', 'sessions'] as const
export type Source = (typeof sources)[number]
export type Link = { title?: string; url: string; sessionId?: string }
export type Workspace = { id: string; name: string; urls: string[] }
export type Operation =
  | 'copyUrl'
  | 'pinTab'
  | 'muteTab'
  | 'duplicateTab'
  | 'moveTo'
  | 'closeTabs'
export interface Services {
  execute: (
    action: Operation,
    tabs: Tab[],
    destination?: number,
    keep?: Tab[],
  ) => Promise<void>
  available: readonly Source[]
  allowed: (source: Source) => Promise<boolean>
  permission: (source: Source, enable: boolean) => Promise<boolean>
  listen: (refresh: () => void) => () => void
  lookup: (source: Source, query: string) => Promise<Link[]>
  open: (link: Link) => Promise<void>
  load: () => Promise<Workspace[]>
  save: (workspace: Workspace) => Promise<void>
  forget: (id: string) => Promise<void>
  restore: (urls: string[]) => Promise<void>
}
export function addresses(tabs: Tab[], windowId?: number) {
  return [
    ...new Set(
      tabs.flatMap((tab) => {
        if (tab.incognito || (windowId != null && tab.windowId !== windowId))
          return []
        const url = safeAddress(tab.url)
        return url ? [url] : []
      }),
    ),
  ]
}
export function webUrl(engine: Preferences['engine'], query: string) {
  if (engine === 'off' || !query.trim()) return
  const base = {
    google: 'https://www.google.com/search',
    duckduckgo: 'https://duckduckgo.com/',
    bing: 'https://www.bing.com/search',
  }
  return `${base[engine]}?q=${encodeURIComponent(query.trim())}`
}
export function sourceQuery(query: string) {
  const match = /^:(bookmarks|history|closed|web)(?:\s+(.*))?$/i.exec(
    query.trim(),
  )
  if (!match) return
  const name = match[1].toLowerCase()
  return {
    source: (name === 'closed' ? 'sessions' : name) as Source | 'web',
    text: match[2] ?? '',
  }
}
