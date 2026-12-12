import { useLayoutEffect, useRef } from 'preact/hooks'
import { t } from '../../i18n'
import { Command } from './CommandHelp'
import { FilterIcon, SearchIcon } from './Icons'

export function Search({
  value,
  onInput,
  onKeyDown,
  onFilters,
  focusFilters,
  showShortcuts,
  tabMode,
  activeId,
  count,
  source,
  active,
  remove,
}) {
  const input = useRef(null)
  const filter = useRef(null)
  useLayoutEffect(() => {
    if (focusFilters.current) {
      focusFilters.current = false
      filter.current?.focus()
    } else input.current?.focus()
  }, [])

  return (
    <>
      <div class='@container flex shrink-0 items-center gap-2 border-b border-border ps-4 pe-2 text-muted-foreground focus-within:border-match focus-within:text-match'>
        <span class='@max-[16rem]:hidden'>
          <SearchIcon />
        </span>
        <input
          ref={input}
          type='text'
          dir='auto'
          role='combobox'
          aria-label={t('search')}
          aria-autocomplete='list'
          aria-controls='tabs'
          aria-expanded={count > 0}
          aria-activedescendant={activeId}
          aria-describedby='instructions'
          value={value}
          onInput={onInput}
          onKeyDown={onKeyDown}
          placeholder={t(active.length ? 'refineSearch' : 'searchHint')}
          autoComplete='off'
          spellCheck={false}
          class='min-w-0 flex-1 bg-transparent py-3.5 text-base text-foreground outline-none placeholder:text-muted-foreground'
        />
        <span class='sr-only' id='instructions'>
          {t('instructions')} {tabMode === 'actions' && t('tabActionsHelp')}{' '}
          {active.length > 0 && t('clearFilterHelp')}
        </span>
        <output
          aria-atomic='true'
          class={
            count || source
              ? 'rounded-full bg-muted px-2.5 py-1 text-xs font-medium tabular-nums text-muted-foreground @max-[20rem]:sr-only'
              : 'sr-only'
          }
        >
          {source ? (
            t(source)
          ) : count === 0 ? (
            <span class='sr-only'>{t('noTabs')}</span>
          ) : count === 1 ? (
            t('oneTab')
          ) : (
            t('manyTabs', count.toLocaleString())
          )}
        </output>
        <span
          class={`shrink-0 rounded-md text-xs @max-[22rem]:[&_kbd]:sr-only ${active.length ? 'bg-selection text-match' : 'text-muted-foreground'}`}
        >
          <Command
            name='filters'
            buttonRef={filter}
            label={t('filters')}
            icon={<FilterIcon />}
            keys={showShortcuts && ':'}
            onClick={onFilters}
          />
        </span>
      </div>
      {active.length > 0 && (
        <div class='flex max-h-28 shrink-0 flex-wrap gap-1.5 overflow-auto border-b border-border px-4 py-2'>
          {active.map((key) => {
            const label = key === 'recent' ? t('recentTabs') : t(key)
            return (
              <button
                key={key}
                type='button'
                class='flex min-h-6 items-center gap-1.5 rounded-md bg-selection px-2 py-1 text-xs font-medium text-match hover:underline'
                aria-label={`${t('removeFilter')} · ${label}`}
                onClick={() => {
                  remove(key)
                  input.current?.focus()
                }}
              >
                {label}
                <span aria-hidden='true'>×</span>
              </button>
            )
          })}
          <span class='sr-only' role='status'>
            {t('filters')} ·{' '}
            {active
              .map((key) => t(key === 'recent' ? 'recentTabs' : key))
              .join(', ')}
          </span>
        </div>
      )}
    </>
  )
}
