import { prepareTab } from '../src/core/search'
import { parseShortcut } from '../src/core/shortcuts'
import type { TabList } from '../src/core/tabList'

const sites = [
  ['Project handbook · Getting started', 'docs'],
  ['Project boards · Product design', 'design'],
  ['Project issues · Keyboard navigation', 'issues'],
  ['Focus radio · Live', 'radio'],
  [
    'Design tokens and accessible colour combinations for every screen size',
    'studio',
  ],
  ['إدارة المشروع · Roadmap', 'team'],
  ['', 'archive'],
]

export const favicon =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><rect width="20" height="20" rx="5" fill="#5345ca"/><path fill="white" d="M5 5h10v2H5zm0 4h10v2H5zm0 4h6v2H5z"/></svg>',
  )

export function tabs(count: number): TabList {
  return Array.from({ length: count }, (_, index) => {
    const [title, host] = sites[index % sites.length]
    const page = Math.floor(index / sites.length) + 1
    return prepareTab({
      id: index + 1,
      index: Math.floor(index / 2),
      windowId: (index % 2) + 1,
      title: page === 1 ? title : `${title || host} · ${page}`,
      url: `https://${host}.test/${page === 1 ? '' : page}`,
      pinned: host === 'radio',
      mutedInfo: { muted: host === 'studio' },
      discarded: host === 'archive',
      audible: host === 'radio',
      favIconUrl: host === 'docs' ? favicon : undefined,
    })
  })
}

export function shortcuts(mac: boolean) {
  return {
    toggle: parseShortcut(mac ? 'Alt+Command+K' : 'Alt+K', mac),
    quickSwitch: parseShortcut(mac ? 'Command+Shift+K' : 'Alt+Q', mac),
  }
}
