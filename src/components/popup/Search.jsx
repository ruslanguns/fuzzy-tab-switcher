import { useEffect, useRef } from 'preact/hooks'
import { t } from '../../i18n'

export function Search({ value, onInput, onKeyDown, activeId, count }) {
  const input = useRef(null)
  useEffect(() => {
    input.current?.focus()
  }, [])

  return (
    <div class='flex items-center gap-2 border-b border-border bg-secondary/50 px-3 focus-within:ring-2 focus-within:ring-inset focus-within:ring-ring'>
      <svg
        aria-hidden='true'
        width='16'
        height='16'
        viewBox='0 0 24 24'
        fill='none'
        stroke='currentColor'
        strokeWidth='2'
        strokeLinecap='round'
      >
        <circle cx='11' cy='11' r='8' />
        <path d='m21 21-4.3-4.3' />
      </svg>
      <input
        ref={input}
        type='text'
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
        placeholder={t('search')}
        autoComplete='off'
        spellCheck={false}
        class='min-w-0 flex-1 bg-transparent py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground'
      />
      <span class='sr-only' id='instructions'>
        {t('instructions')}
      </span>
      <output aria-atomic='true' class='text-xs text-muted-foreground'>
        {count === 0 ? (
          <span class='sr-only'>{t('noTabs')}</span>
        ) : count === 1 ? (
          t('oneTab')
        ) : (
          t('manyTabs', count.toLocaleString())
        )}
      </output>
      <span
        aria-hidden='true'
        class='flex items-center gap-1 text-xs text-muted-foreground'
      >
        <kbd class='rounded border border-border bg-muted px-1.5'>↵</kbd>
        {t('select')}
      </span>
    </div>
  )
}
