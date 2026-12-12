import { useSignal } from '@preact/signals'
import { type ComponentChildren, Fragment } from 'preact'
import { useLayoutEffect, useRef } from 'preact/hooks'
import { sourceQuery } from '../../core/library'
import { matchChoices } from '../../core/query'
import { useChoiceNavigation } from '../../hooks/useChoiceNavigation'
import { t } from '../../i18n'
import { keepSearchFocus } from './CommandHelp'
import { BackIcon, EnterIcon } from './Icons'

export type Choice = {
  id: string
  label: string
  icon: ComponentChildren
  section: string
  keywords?: string
  description?: string
  hint?: string
  count?: number
  active?: boolean
  choose: (query?: string) => void
}
type Props = {
  mode: 'filters' | 'actions' | 'moveTo'
  initial?: string
  advance?: () => void
  context?: string
  items: Choice[]
  wrap: boolean
  back: () => void
  busy: boolean
}
export function Palette({
  mode,
  initial = '',
  advance,
  context,
  items,
  wrap,
  back,
  busy,
}: Props) {
  const term = useSignal(initial)
  const input = useRef<HTMLInputElement>(null)
  const provider =
    mode === 'filters' ? sourceQuery(`:${term.value}`) : undefined
  const options = provider
    ? items.filter((item) => item.id === provider.source)
    : matchChoices(items, term.value)
  const { index, select, navigate, current } = useChoiceNavigation(
    options.length,
    wrap,
  )
  const selected = options[index]
  const placeholder = t(
    mode === 'filters'
      ? 'findFilter'
      : mode === 'moveTo'
        ? 'findWindow'
        : 'findAction',
  )
  const choose = (choice: Choice) => {
    if (!busy) choice.choose(provider?.text || undefined)
  }
  useLayoutEffect(() => {
    input.current?.focus()
  }, [])
  return (
    <main class='@container flex max-h-[590px] w-[500px] max-w-full flex-col bg-background text-foreground'>
      <header class='flex shrink-0 items-center gap-2 border-b border-border px-3 py-2 focus-within:border-match'>
        <button
          type='button'
          class='grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring'
          aria-label={t('returnSearch')}
          onClick={back}
        >
          <BackIcon />
        </button>
        <span class='shrink-0 rounded-md bg-selection px-2 py-1 text-xs font-medium text-match @max-[20rem]:sr-only'>
          {t(mode)}
        </span>
        <input
          type='text'
          ref={input}
          role='combobox'
          aria-label={placeholder}
          placeholder={placeholder}
          aria-expanded={!!selected}
          aria-controls='choices'
          aria-autocomplete='list'
          aria-activedescendant={selected ? `choice-${selected.id}` : undefined}
          aria-describedby='palette-help'
          value={term.value}
          autoComplete='off'
          spellcheck={false}
          class='min-w-0 flex-1 bg-transparent py-1.5 text-base outline-none placeholder:text-muted-foreground'
          onInput={(event) => {
            term.value = event.currentTarget.value
            select(0)
          }}
          onKeyDown={(event) => {
            if (
              event.isComposing ||
              event.defaultPrevented ||
              navigate(event) ||
              event.metaKey ||
              event.ctrlKey ||
              event.altKey
            )
              return
            if (event.key === 'Tab' && !event.shiftKey && advance) {
              event.preventDefault()
              if (!event.repeat) advance()
              return
            }
            if (event.key === 'Backspace' && !term.value) {
              event.preventDefault()
              back()
              return
            }
            if (!selected) return
            const token =
              selected.hint?.startsWith(':') &&
              selected.hint.slice(1) === term.value.toLowerCase()
            if (
              event.key === 'Enter' ||
              (event.key === ' ' && token && selected.count != null)
            ) {
              event.preventDefault()
              if (!event.repeat) choose(selected)
            }
          }}
        />
      </header>
      {context && (
        <div
          class='truncate border-b border-border bg-secondary/40 px-4 py-2 text-xs text-muted-foreground'
          dir='auto'
        >
          {context}
        </div>
      )}
      <output class='sr-only' aria-live='polite'>
        {options.length} {t(mode)}
      </output>
      <div
        role='listbox'
        id='choices'
        hidden={!selected}
        aria-label={t(mode)}
        class='min-h-0 overflow-y-auto px-2 pb-2'
      >
        {options.map((item, i) => {
          const active = index === i
          return (
            <Fragment key={item.id}>
              {item.section !== options[i - 1]?.section && (
                <div
                  aria-hidden='true'
                  class='px-3 pt-3 pb-1.5 text-xs font-semibold text-match'
                >
                  {item.count != null ? t('filterHelp') : item.section}
                </div>
              )}
              <button
                type='button'
                tabIndex={-1}
                role='option'
                id={`choice-${item.id}`}
                name={item.id}
                ref={active ? current : null}
                aria-selected={active}
                disabled={busy}
                class='flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-start text-sm hover:bg-muted'
                onMouseDown={(e) => e.preventDefault()}
                onMouseMove={(e) => {
                  if (e.movementX || e.movementY) select(i)
                }}
                onClick={() => choose(item)}
              >
                <span
                  aria-hidden='true'
                  class={`grid size-7 shrink-0 place-items-center rounded-lg text-match ${active ? 'bg-background/70' : 'bg-secondary'}`}
                >
                  {item.active ? '✓' : item.icon}
                </span>
                <span class='min-w-0 flex-1 wrap-anywhere'>
                  <span class='font-semibold'>{item.label}</span>
                  {item.description && (
                    <span class='mt-0.5 block text-xs text-muted-foreground'>
                      {item.description}
                    </span>
                  )}
                </span>
                {item.hint && (
                  <kbd class='shrink-0 rounded border border-border bg-background px-1.5 py-0.5 text-xs text-foreground @max-[24rem]:sr-only'>
                    {item.hint}
                  </kbd>
                )}
                {item.count != null && (
                  <span class='min-w-6 rounded-md bg-secondary px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums text-match'>
                    {item.count}
                    <span class='sr-only'> {t('afterToggle')}</span>
                  </span>
                )}
              </button>
            </Fragment>
          )
        })}
      </div>
      {!selected && (
        <p
          role='status'
          class='px-4 py-9 text-center text-sm text-muted-foreground'
        >
          {t('noChoices')}
        </p>
      )}
      <footer
        id='palette-help'
        onPointerDown={keepSearchFocus}
        class='flex shrink-0 flex-wrap items-center gap-3 border-t border-border bg-secondary/40 px-4 py-2.5 text-xs text-muted-foreground'
      >
        <span>
          <kbd>↑ ↓</kbd> {t('navigate')}
        </span>
        <span>
          <kbd>Esc</kbd> {t('goBack')}
        </span>
        {advance && (
          <span>
            <kbd>Tab</kbd> {t('filters')}
          </span>
        )}
        {selected && (
          <span class='ms-auto flex items-center gap-1.5 font-medium text-match'>
            <EnterIcon />
            {selected.active
              ? t('removeFilter')
              : selected.count != null
                ? t('applyFilter')
                : t('choose')}
          </span>
        )}
      </footer>
    </main>
  )
}
