import type { ReadonlySignal, Signal } from '@preact/signals'
import { useSignal } from '@preact/signals'
import { type Action, filters, supportedFilter } from '../../core/actions'
import { cleanupPlan } from '../../core/addresses'
import { type Operation, type Services, sourceQuery } from '../../core/library'
import type { Preferences } from '../../core/preferences'
import { matchesShortcut, parseShortcut } from '../../core/shortcuts'
import type { Tab } from '../../core/tabList'
import type { useTabs } from '../../hooks/useTabs'
import { t } from '../../i18n'
import { ActionIcon } from './Icons'
import { Library, Spaces } from './Library'
import { chip, hint, Panel, primary, row } from './Panel'

export type PopupTabs = Pick<
  ReturnType<typeof useTabs>,
  | 'privateWindow'
  | 'currentWindowId'
  | 'visibleTabs'
  | 'localTabs'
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
  settings: () => void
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
    'actions' | 'sources' | 'workspaces' | 'moveTo' | 'closeTabs'
  >()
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
  }
  const label = (key: Action) =>
    parseShortcut(p.bindings[key], mac)?.labels.join(' + ')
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
        page.value = 'actions'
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
    if (!action) {
      if (source) return true
      return false
    }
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
  const button = (key: Exclude<Action, 'actions'>, caption = t(key)) => (
    <button
      type='button'
      key={key}
      name={key}
      disabled={busy.value}
      class='flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-secondary/50 px-3 py-2 text-start text-xs font-medium hover:bg-selection focus-visible:bg-selection disabled:opacity-50'
      onClick={() => invoke(key)}
    >
      <ActionIcon action={key} />
      <span>{caption}</span>
      {label(key) && (
        <kbd class='ms-auto rounded border border-border bg-background px-1.5 py-0.5 font-sans text-[0.6875rem] text-muted-foreground'>
          {label(key)}
        </kbd>
      )}
    </button>
  )
  function content() {
    switch (page.value) {
      case 'sources':
        return (
          <Library
            services={services}
            back={back}
            initial={source}
            engine={p.engine}
            settings={() => {
              back()
              settings()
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
      case 'moveTo':
        return (
          <Panel title={t('moveTo')} back={back}>
            <button
              type='button'
              disabled={busy.value}
              class={row}
              onClick={() => run('moveTo', targets)}
            >
              {t('newWindow')}
            </button>
            {[
              ...new Set(tabs.localTabs.value.map((item) => item.tab.windowId)),
            ].map((id) => (
              <button
                type='button'
                class={row}
                key={id}
                disabled={
                  busy.value || targets.every((tab) => tab.windowId === id)
                }
                onClick={() => run('moveTo', targets, id)}
              >
                {t('windowLabel')} {id} ·{' '}
                {
                  tabs.localTabs.value.find(
                    (item) => item.tab.windowId === id && item.tab.active,
                  )?.tab.title
                }
              </button>
            ))}
          </Panel>
        )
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
        return (
          <Panel title={t('actions')} back={back}>
            <section class='grid grid-cols-1 gap-1.5 @min-[25rem]:grid-cols-2'>
              <h2 class='col-span-full mb-1 truncate font-semibold'>
                {marked.length
                  ? `${t('marked')} · ${marked.length}`
                  : selected?.title || selected?.url || t('noTabs')}
              </h2>
              {selected &&
                button(
                  'markTab',
                  marks.value.has(selected.id ?? -1)
                    ? t('unmark')
                    : t('markTab'),
                )}
              {marked.length > 0 && (
                <button
                  type='button'
                  class={chip}
                  onClick={() => {
                    marks.value = new Set()
                    back()
                  }}
                >
                  {t('clearMarks')}
                </button>
              )}
              {!!targets.length && (
                <>
                  {button('copyUrl')}
                  {button(
                    'pinTab',
                    targets.every((tab) => tab.pinned)
                      ? t('unpin')
                      : t('pinTab'),
                  )}
                  {targets.some((tab) => tab.mutedInfo !== undefined) &&
                    button(
                      'muteTab',
                      targets.every((tab) => tab.mutedInfo?.muted)
                        ? t('unmute')
                        : t('muteTab'),
                    )}
                  {button('duplicateTab')}
                  {button('moveTo')}
                  {button('closeTabs')}
                </>
              )}
              {button('cleanDuplicates')}
            </section>
            <section class='grid grid-cols-1 gap-1.5 border-t border-border pt-3 @min-[25rem]:grid-cols-2'>
              {button('nextRecent')}
              {button('previousRecent')}
              {!restricted && (
                <>
                  {button('workspaces')}
                  {button('sources')}
                </>
              )}
            </section>
            <section class='border-t border-border pt-3'>
              <h2 class='font-semibold'>{t('filters')}</h2>
              <p class={hint}>{t('filterHelp')}</p>
              <div class='mt-2 flex flex-wrap gap-2'>
                {filters
                  .filter((key) =>
                    supportedFilter(key, tabs.localTabs.value, p.scope),
                  )
                  .map((key) => {
                    const token = `:${key}`
                    const words = query.value
                      .trim()
                      .split(/\s+/)
                      .filter(Boolean)
                    const active = words.some(
                      (word) => word.toLowerCase() === token,
                    )
                    return (
                      <button
                        type='button'
                        class={chip}
                        key={key}
                        aria-pressed={active}
                        onClick={() => {
                          const values = words.filter(
                            (word) => word.toLowerCase() !== token,
                          )
                          if (!active) values.push(token)
                          query.value = values.join(' ')
                          previous.value = undefined
                          resetSelection()
                          back()
                        }}
                      >
                        {token} · {t(key)}
                      </button>
                    )
                  })}
              </div>
            </section>
          </Panel>
        )
    }
  }
  return {
    panel: content(),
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
