import { useEffect, useRef } from 'preact/hooks'
import { t } from '../../i18n'

export function Search({ value, onInput, onKeyDown, activeId, count }) {
  const input = useRef(null)
  useEffect(() => {
    input.current?.focus()
  }, [])

  return (
    <div class='@container flex shrink-0 items-center gap-3 border-b border-border px-4 text-muted-foreground focus-within:border-match focus-within:text-match'>
      <svg
        aria-hidden='true'
        width='20'
        height='20'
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
        placeholder={t('search')}
        autoComplete='off'
        spellCheck={false}
        class='min-w-0 flex-1 bg-transparent py-3.5 text-base text-foreground outline-none placeholder:text-muted-foreground'
      />
      <span class='sr-only' id='instructions'>
        {t('instructions')}
      </span>
      <output
        aria-atomic='true'
        class={
          count
            ? 'rounded-full bg-muted px-2.5 py-1 text-xs font-medium tabular-nums text-muted-foreground @max-[20rem]:sr-only'
            : 'sr-only'
        }
      >
        {count === 0 ? (
          <span class='sr-only'>{t('noTabs')}</span>
        ) : count === 1 ? (
          t('oneTab')
        ) : (
          t('manyTabs', count.toLocaleString())
        )}
      </output>
    </div>
  )
}
