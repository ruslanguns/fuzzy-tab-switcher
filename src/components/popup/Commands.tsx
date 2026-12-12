import {
  type Action,
  type Filter,
  filters,
  supportedFilter,
} from '../../core/actions'
import type { Source } from '../../core/library'
import type { Preferences } from '../../core/preferences'
import { splitQuery } from '../../core/query'
import {
  parseShortcut,
  settingsShortcut,
  shortcutLabel,
} from '../../core/shortcuts'
import type { Tab } from '../../core/tabList'
import { t } from '../../i18n'
import { ActionIcon, SearchIcon, SettingsIcon } from './Icons'
import { type Choice, Palette } from './Palette'
import type { PopupTabs } from './useTabActions'

const descriptions = {
  audio: 'audioHelp',
  muted: 'mutedHelp',
  pinned: 'pinnedHelp',
  sleeping: 'sleepingHelp',
  here: 'hereHelp',
  other: 'otherHelp',
  recent: 'recentHelp',
  duplicates: 'duplicatesHelp',
} as const
const sourceHelp = {
  bookmarks: 'bookmarksHelp',
  history: 'historyHelp',
  sessions: 'sessionsHelp',
  web: 'webHelp',
} as const
type Props = {
  mode: 'filters' | 'actions'
  initial: string
  advance: () => void
  tabs: PopupTabs
  prefs: Preferences
  mac: boolean
  query: string
  selected?: Tab
  targets: Tab[]
  marked: number
  isMarked: boolean
  clearMarks: () => void
  invoke: (key: Action) => void
  apply: (key: Filter) => void
  sources: readonly Source[]
  openSource: (source: Source | 'web', text?: string) => void
  settings: (page?: 'keyboard') => void
  back: () => void
  busy: boolean
}
export function Commands({
  mode,
  initial,
  advance,
  tabs,
  prefs,
  query,
  mac,
  selected,
  targets,
  marked,
  isMarked,
  clearMarks,
  invoke,
  apply,
  sources,
  openSource,
  settings,
  back,
  busy,
}: Props) {
  const { active, text } = splitQuery(query)
  const items: Choice[] = []
  const section = marked ? `${t('marked')} · ${marked}` : t('selectedTab')
  const add = (
    id: Exclude<Action, 'actions'>,
    label = t(id),
    group = section,
  ) => {
    const hint = shortcutLabel(parseShortcut(prefs.bindings[id], mac))
    items.push({
      id,
      label,
      section: group,
      hint,
      icon: <ActionIcon action={id} />,
      choose: () => invoke(id),
    })
  }
  if (mode === 'actions') {
    if (targets.length) {
      add('copyUrl')
      add(
        'pinTab',
        targets.every((tab) => tab.pinned) ? t('unpin') : t('pinTab'),
      )
      if (targets.some((tab) => tab.mutedInfo !== undefined))
        add(
          'muteTab',
          targets.every((tab) => tab.mutedInfo?.muted)
            ? t('unmute')
            : t('muteTab'),
        )
      add('duplicateTab')
      add('moveTo')
      if (selected) add('markTab', isMarked ? t('unmark') : t('markTab'))
      if (marked)
        items.push({
          id: 'clearMarks',
          label: t('clearMarks'),
          section,
          icon: <ActionIcon action='markTab' />,
          choose: clearMarks,
        })
      add('closeTabs')
    }
    const general = t('general')
    add('cleanDuplicates', t('cleanDuplicates'), general)
    add('nextRecent', t('nextRecent'), general)
    add('previousRecent', t('previousRecent'), general)
    if (!tabs.privateWindow.value) {
      add('workspaces', t('workspaces'), general)
      add('sources', t('sources'), general)
    }
    items.push(
      {
        id: 'settings',
        section: general,
        label: t('settings'),
        hint: shortcutLabel(settingsShortcut(mac)),
        icon: <SettingsIcon />,
        choose: () => settings(),
      },
      {
        id: 'keyboard',
        section: general,
        label: t('keyboardShortcuts'),
        icon: <SettingsIcon />,
        choose: () => settings('keyboard'),
      },
    )
  }
  for (const key of filters) {
    if (
      !active.includes(key) &&
      !supportedFilter(key, tabs.localTabs.value, prefs.scope)
    )
      continue
    const applied = active.includes(key)
    const label = key === 'recent' ? t('recentTabs') : t(key)
    items.push({
      id: key,
      section: t('filters'),
      label: applied ? `${t('removeFilter')} · ${label}` : label,
      keywords: `${key} ${t('filters')}`,
      description: t(descriptions[key]),
      icon: <ActionIcon action={key} />,
      hint: `:${key}`,
      active: applied,
      count: tabs.filterCounts.value[key],
      choose: () => apply(key),
    })
  }
  if (!tabs.privateWindow.value) {
    for (const source of [...sources, 'web' as const]) {
      const token = source === 'sessions' ? 'closed' : source
      items.push({
        id: source,
        section: t('sources'),
        label: t(source),
        keywords: token,
        description: t(sourceHelp[source]),
        hint: `:${token}`,
        icon: <SearchIcon />,
        choose: (query) => openSource(source, query),
      })
    }
  }
  return (
    <Palette
      mode={mode}
      initial={initial}
      advance={mode === 'actions' ? advance : undefined}
      items={items}
      wrap={prefs.wrapNavigation}
      back={back}
      busy={busy}
      context={
        mode === 'filters'
          ? text.trim() || undefined
          : marked
            ? undefined
            : selected?.title || selected?.url
      }
    />
  )
}
