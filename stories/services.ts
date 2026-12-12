import type { Signal } from '@preact/signals'
import type { Services, Source, Workspace } from '../src/core/library'
import { sources } from '../src/core/library'
import { prepareTab } from '../src/core/search'
import type { TabList } from '../src/core/tabList'

export function demoServices(
  items: Signal<TabList>,
  feedback: Signal<string>,
): Services {
  const access = new Set<Source>()
  const spaces = new Map<string, Workspace>()
  let id = items.value.length
  return {
    available: sources,
    allowed: async (source) => access.has(source),
    permission: async (source, enable) => {
      if (enable) access.add(source)
      else access.delete(source)
      return true
    },
    listen: () => () => {},
    lookup: async (source, text) =>
      [
        { title: `Demo · ${source}`, url: `https://${source}.test/` },
        { title: `Project · ${source}`, url: `https://${source}.test/project` },
      ].filter((link) => link.title.includes(text)),
    async open(link) {
      feedback.value = link.url
    },
    load: async () => [...spaces.values()],
    async save(space) {
      spaces.set(space.id, space)
    },
    async forget(key) {
      spaces.delete(key)
    },
    async restore(urls) {
      const open = new Set(items.value.map((item) => item.tab.url))
      items.value = [
        ...items.value,
        ...urls
          .filter((url) => !open.has(url))
          .map((url) =>
            prepareTab({ id: ++id, index: id, windowId: 1, url, title: url }),
          ),
      ]
    },
    async execute(action, tabs, destination) {
      if (action === 'copyUrl') {
        feedback.value = tabs.map((tab) => tab.url).join(' · ')
        return
      }
      const ids = new Set(tabs.map((tab) => tab.id))
      items.value = items.value.flatMap<TabList[number]>((item) => {
        const { tab } = item
        if (!ids.has(tab.id)) return [item]
        switch (action) {
          case 'closeTabs':
            return []
          case 'duplicateTab':
            return [item, prepareTab({ ...tab, id: ++id })]
          case 'pinTab':
            return [
              prepareTab({ ...tab, pinned: !tabs.every((t) => t.pinned) }),
            ]
          case 'muteTab':
            return [
              prepareTab({
                ...tab,
                mutedInfo: { muted: !tabs.every((t) => t.mutedInfo?.muted) },
              }),
            ]
          default:
            return [prepareTab({ ...tab, windowId: destination ?? id + 1 })]
        }
      })
    },
  }
}
