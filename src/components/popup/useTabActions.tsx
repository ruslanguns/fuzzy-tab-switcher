import type { ReadonlySignal, Signal } from '@preact/signals'
import { useSignal } from '@preact/signals'
import { useRef } from 'preact/hooks'
import type { Action, Filter } from '../../core/actions'
import { cleanupPlan } from '../../core/addresses'
import { type Operation, type Services, sourceQuery } from '../../core/library'
import type { Preferences } from '../../core/preferences'
import { splitQuery, toggleFilter, withFilters } from '../../core/query'
import { matchesShortcut, parseShortcut } from '../../core/shortcuts'
import type { Tab } from '../../core/tabList'
import type { useTabs } from '../../hooks/useTabs'
import { t } from '../../i18n'
import { Commands } from './Commands'
import { ActionIcon } from './Icons'
import { Library, Spaces } from './Library'
import { type Choice, Palette } from './Palette'
import { chip, hint, Panel, primary } from './Panel'

export type PopupTabs = Pick<
  ReturnType<typeof useTabs>,
  | 'privateWindow'
  | 'currentWindowId'
  | 'visibleTabs'
  | 'localTabs'
  | 'filterCounts'
  | 'filteredResults'
  | 'failed'
  | 'isLoading'
>
type Props = {
  tabs: PopupTabs
  services: Services
  query: Signal<string>
  preferences: Preferences
  mac: boolean
  selectedIndex: ReadonlySignal<number>
  selectIndex: (index: number) => void
  resetSelection: () => void
  settings: (page?: 'searchPrefs' | 'keyboard') => void
}
type Review = { remove: Tab[]; keep: Tab[] }
export function useTabActions({
  tabs,
  services,
  query,
  preferences: p,
  mac,
  selectedIndex,
  selectIndex,
  resetSelection,
  settings,
}: Props) {
  const page = useSignal<
    'actions' | 'filters' | 'sources' | 'workspaces' | 'moveTo' | 'closeTabs'
  >()
  const focusFilters = useRef(false)
  const term = useSignal('')
  const requestedSource = useSignal<ReturnType<typeof sourceQuery>>()
  const marks = useSignal(new Set<number>())
  const busy = useSignal(false)
  const message = useSignal<'done' | 'actionError' | 'protectedTabs'>()
  const review = useSignal<Review>({ remove: [], keep: [] })
  const previous = useSignal<string>()
  const restricted = tabs.privateWindow.value
  const source = restricted ? undefined : sourceQuery(query.value)
  const results = source ? [] : tabs.filteredResults.value
  const selected = results[selectedIndex.value]?.tab
  const marked = marks.value.size
    ? tabs.visibleTabs.value
        .filter(({ tab }) => tab.id != null && marks.value.has(tab.id))
        .map(({ tab }) => tab)
    : []
  const targets = marked.length ? marked : selected ? [selected] : []
  const back = () => {
    page.value = undefined
    requestedSource.value = undefined
    term.value = ''
  }
  function showPalette(mode: 'filters' | 'actions', initial = '') {
    if (busy.value) return
    message.value = undefined
    term.value = initial
    page.value = mode
  }
  function applyFilter(key: Filter) {
    const { text, active } = splitQuery(query.value)
    query.value = withFilters(text, toggleFilter(active, key))
    previous.value = undefined
    message.value = undefined
    resetSelection()
    back()
  }
  function mark(tab: Tab) {
    if (tab.id == null) return
    const next = new Set(marks.value)
    if (next.has(tab.id)) next.delete(tab.id)
    else next.add(tab.id)
    marks.value = next
  }
  async function run(
    action: Operation,
    items: Tab[],
    destination?: number,
    keep?: Tab[],
  ) {
    if (busy.value || !items.length) return
    busy.value = true
    try {
      await services.execute(action, items, destination, keep)
      marks.value = new Set()
      message.value = 'done'
    } catch {
      message.value = 'actionError'
    } finally {
      busy.value = false
      back()
    }
  }
  function invoke(action: Action) {
    message.value = undefined
    if (busy.value) return
    switch (action) {
      case 'actions':
        showPalette('actions')
        return
      case 'markTab':
        if (selected) mark(selected)
        back()
        return
      case 'sources':
      case 'workspaces':
        if (!restricted) page.value = action
        return
      case 'nextRecent':
      case 'previousRecent': {
        if (previous.value === undefined) {
          previous.value = query.value
          query.value = ':recent'
          resetSelection()
        }
        const length = tabs.filteredResults.value.length
        if (length)
          selectIndex(
            (selectedIndex.value +
              (action === 'nextRecent' ? 1 : -1) +
              length) %
              length,
          )
        back()
        return
      }
      case 'cleanDuplicates': {
        const plans = cleanupPlan(results, p.ignoreTracking)
        review.value = {
          remove: plans.flatMap((plan) => plan.remove),
          keep: plans.flatMap((plan) => plan.keep),
        }
        page.value = 'closeTabs'
        return
      }
      case 'closeTabs':
        review.value = {
          remove: targets.filter((tab) => !tab.pinned),
          keep: targets.filter((tab) => tab.pinned),
        }
        page.value = 'closeTabs'
        return
      case 'moveTo':
        if (targets.length) page.value = 'moveTo'
        return
      default:
        run(action, targets)
    }
  }
  function keyDown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing) return false
    if (event.key === 'Enter' && source && !restricted) {
      event.preventDefault()
      invoke('sources')
      return true
    }
    const action = (Object.keys(p.bindings) as Action[]).find((key) =>
      matchesShortcut(event, parseShortcut(p.bindings[key], mac)),
    )
    if (!action) return !!source
    event.preventDefault()
    if (!event.repeat || action === 'nextRecent' || action === 'previousRecent')
      invoke(action)
    return true
  }
  function dismiss() {
    if (page.value) {
      back()
      return true
    }
    if (previous.value !== undefined) {
      query.value = previous.value
      previous.value = undefined
      resetSelection()
      return true
    }
    if (marks.value.size) {
      marks.value = new Set()
      return true
    }
    return false
  }
  function content() {
    switch (page.value) {
      case 'sources':
        return (
          <Library
            services={services}
            back={back}
            initial={requestedSource.value ?? source}
            wrap={p.wrapNavigation}
            engine={p.engine}
            settings={() => {
              back()
              settings('searchPrefs')
            }}
          />
        )
      case 'workspaces':
        return (
          <Spaces
            services={services}
            back={back}
            tabs={tabs.visibleTabs.value.map((item) => item.tab)}
            windowId={tabs.currentWindowId.value}
          />
        )
      case 'moveTo': {
        const items: Choice[] = [
          {
            id: 'newWindow',
            label: t('newWindow'),
            section: t('moveTo'),
            icon: <ActionIcon action='moveTo' />,
            choose: () => run('moveTo', targets),
          },
        ]
        const windows = new Map<number, string>()
        for (const { tab } of tabs.localTabs.value) {
          if (tab.windowId == null) continue
          if (tab.active || !windows.has(tab.windowId))
            windows.set(tab.windowId, tab.title || tab.url || t('untitled'))
        }
        for (const [id, title] of windows) {
          if (targets.every((tab) => tab.windowId === id)) continue
          items.push({
            id: `window-${id}`,
            label: title,
            section: t('moveTo'),
            icon: <ActionIcon action='moveTo' />,
            description: `${t('windowLabel')} ${id}`,
            choose: () => run('moveTo', targets, id),
          })
        }
        return (
          <Palette
            mode='moveTo'
            items={items}
            wrap={p.wrapNavigation}
            back={back}
            busy={busy.value}
          />
        )
      }
      case 'closeTabs': {
        const { keep, remove } = review.value
        return (
          <Panel title={t('reviewClose')} back={back}>
            <p class={hint}>{t('closeHelp')}</p>
            {keep.length > 0 && (
              <>
                <h2 class='font-semibold'>
                  {t('keeping')} · {keep.length}
                </h2>
                <TabPreview tabs={keep} />
              </>
            )}
            <h2 class='font-semibold'>
              {t('closeTabs')} · {remove.length}
            </h2>
            {remove.length ? (
              <TabPreview tabs={remove} />
            ) : (
              <p>{t('protectedTabs')}</p>
            )}
            <div class='flex gap-2'>
              <button type='button' class={chip} onClick={back}>
                {t('cancel')}
              </button>
              <button
                type='button'
                class={primary}
                disabled={!remove.length || busy.value}
                onClick={() => run('closeTabs', remove, undefined, keep)}
              >
                {t('confirmClose')} · {remove.length}
              </button>
            </div>
          </Panel>
        )
      }
      case 'actions':
      case 'filters':
        return (
          <Commands
            mode={page.value}
            initial={term.value}
            advance={() => {
              focusFilters.current = true
              back()
            }}
            tabs={tabs}
            prefs={p}
            query={query.value}
            mac={mac}
            selected={selected}
            targets={targets}
            marked={marked.length}
            isMarked={marks.value.has(selected?.id ?? -1)}
            clearMarks={() => {
              marks.value = new Set()
              back()
            }}
            invoke={invoke}
            apply={applyFilter}
            sources={services.available}
            openSource={(choice, text) => {
              requestedSource.value = {
                source: choice,
                text:
                  text ?? source?.text ?? splitQuery(query.value).text.trim(),
              }
              invoke('sources')
            }}
            settings={(page) => {
              back()
              settings(page)
            }}
            back={back}
            busy={busy.value}
          />
        )
    }
  }
  return {
    panel: content(),
    focusFilters,
    showPalette,
    applyFilter,
    mark,
    marked: marks.value,
    markedCount: marked.length,
    invoke,
    escape: dismiss,
    keyDown,
    message,
    source,
    editing: () => {
      message.value = undefined
      previous.value = undefined
    },
  }
}

function TabPreview({ tabs }: { tabs: Tab[] }) {
  return (
    <ul class='max-h-40 space-y-2 overflow-auto rounded-lg bg-muted p-3 text-xs'>
      {tabs.map((tab) => (
        <li key={tab.id} class='break-all'>
          <strong>
            {tab.title || t('untitled')} · {t('windowLabel')} {tab.windowId}
          </strong>
          <br />
          {tab.url}
        </li>
      ))}
    </ul>
  )
}
