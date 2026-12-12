import { useSignal } from '@preact/signals'
import { useLayoutEffect, useRef } from 'preact/hooks'
import { defaults, type Preferences } from '../../core/preferences'
import type { readShortcuts } from '../../core/shortcuts'
import type { usePreferences } from '../../hooks/usePreferences'
import { t } from '../../i18n'
import { ShortcutEditor } from './CommandHelp'
import { DomainRules } from './DomainRules'

type SettingsProps = {
  preferences: Preferences
  change: (patch: Partial<Preferences>) => void
  shortcuts: ReturnType<typeof readShortcuts>
  status: ReturnType<typeof usePreferences>['status']['value']
  onBack: () => void
}

const pages = ['appearance', 'searchPrefs', 'keyboard'] as const
const appearanceToggles = [
  'compact',
  'showUrls',
  'showIcons',
  'showIndicators',
  'showShortcuts',
] as const
type Toggle = (typeof appearanceToggles)[number] | 'tabNavigation'

export function Settings({
  preferences,
  change,
  shortcuts,
  status,
  onBack,
}: SettingsProps) {
  const page = useSignal<(typeof pages)[number]>('appearance')
  const confirming = useSignal(false)
  const back = useRef<HTMLButtonElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const reset = useRef<HTMLButtonElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    back.current?.focus()
  }, [])
  useLayoutEffect(() => {
    if (confirming.value) cancel.current?.focus()
  }, [confirming.value])
  const toggle = (key: Toggle) => (
    <label
      key={key}
      class='flex min-h-10 cursor-pointer items-center justify-between gap-3 py-1.5'
    >
      {t(key)}
      <input
        type='checkbox'
        name={key}
        checked={preferences[key]}
        onChange={(event) => change({ [key]: event.currentTarget.checked })}
        class='setting-switch'
      />
    </label>
  )
  const select = <K extends 'language' | 'scope' | 'order'>(
    key: K,
    label: string,
    choices: Preferences[K][],
  ) => (
    <label class='flex min-h-11 flex-wrap items-center justify-between gap-2 py-1.5'>
      {label}
      <select
        name={key}
        value={preferences[key]}
        class='max-w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs'
        onChange={(event) => change({ [key]: event.currentTarget.value })}
      >
        {choices.map((option) => (
          <option key={option} value={option}>
            {option === 'en'
              ? 'English'
              : option === 'es'
                ? 'Español'
                : t(option)}
          </option>
        ))}
      </select>
    </label>
  )
  const finishReset = (restore: boolean) => {
    if (restore) change(defaults)
    confirming.value = false
    requestAnimationFrame(() => reset.current?.focus())
  }
  useLayoutEffect(() => {
    if (!confirming.value) return
    const cancelReset = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.isComposing) {
        event.preventDefault()
        finishReset(false)
      }
    }
    document.addEventListener('keydown', cancelReset)
    return () => document.removeEventListener('keydown', cancelReset)
  }, [confirming.value])
  return (
    <main class='settings @container flex h-[524px] w-[500px] max-w-full flex-col overflow-y-auto bg-background text-sm text-foreground'>
      <header class='flex shrink-0 flex-wrap items-center gap-2 px-4 pt-3 pb-2'>
        <button
          ref={back}
          type='button'
          aria-label={t('returnSearch')}
          onClick={onBack}
          class='grid size-8 place-items-center rounded-md hover:bg-muted'
        >
          <svg
            aria-hidden='true'
            width='18'
            height='18'
            viewBox='0 0 24 24'
            fill='none'
            stroke='currentColor'
            strokeWidth='2'
            strokeLinecap='round'
            strokeLinejoin='round'
          >
            <path d='M19 12H5m7-7-7 7 7 7' />
          </svg>
        </button>
        <h1 class='text-base font-semibold'>{t('settings')}</h1>
        <output class='ms-auto text-xs text-muted-foreground'>
          {t(status)}
        </output>
        {status === 'saveError' && (
          <button type='button' onClick={() => change({})} class='underline'>
            {t('retry')}
          </button>
        )}
      </header>
      <nav
        aria-label={t('settings')}
        class='flex shrink-0 flex-wrap gap-x-4 border-b border-border px-5'
      >
        {pages.map((key) => (
          <button
            type='button'
            key={key}
            aria-pressed={page.value === key}
            onClick={() => {
              confirming.value = false
              page.value = key
              if (content.current) content.current.scrollTop = 0
            }}
            class={`border-b-2 px-1 py-2 font-medium ${page.value === key ? 'border-match text-match' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          >
            {t(key)}
          </button>
        ))}
      </nav>
      <div
        ref={content}
        class='min-h-0 flex-1 overflow-y-auto px-5 py-2 @max-[24rem]:flex-none @max-[24rem]:overflow-visible'
      >
        {page.value === 'appearance' && (
          <>
            <fieldset class='flex flex-wrap items-center justify-between gap-2 py-2'>
              <legend class='float-start me-3 py-1.5'>{t('theme')}</legend>
              <div class='flex flex-wrap rounded-lg bg-muted p-1'>
                {(['system', 'light', 'dark'] as const).map((mode) => (
                  <label key={mode} class='cursor-pointer'>
                    <input
                      type='radio'
                      name='theme'
                      value={mode}
                      checked={preferences.theme === mode}
                      onChange={() => change({ theme: mode })}
                      class='peer sr-only'
                    />
                    <span class='block rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground peer-checked:bg-background peer-checked:text-foreground peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-ring'>
                      {t(mode)}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            {select('language', t('displayLanguage'), ['auto', 'en', 'es'])}
            <div class='mt-2 border-t border-border pt-2'>
              {appearanceToggles.map(toggle)}
            </div>
          </>
        )}
        {page.value === 'searchPrefs' && (
          <>
            {select('scope', t('scope'), ['all', 'current'])}
            {select('order', t('order'), ['recent', 'browser'])}
            <div class='mt-2 divide-y divide-border border-t border-border'>
              <DomainRules aliases preferences={preferences} change={change} />
              <DomainRules preferences={preferences} change={change} />
            </div>
          </>
        )}
        {page.value === 'keyboard' && (
          <>
            <div class='border-b border-border py-4'>
              <ShortcutEditor shortcuts={shortcuts} />
            </div>
            {toggle('tabNavigation')}
            <p class='text-xs leading-relaxed text-muted-foreground'>
              {t('instructions')}
            </p>
          </>
        )}
      </div>
      <footer class='flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border bg-secondary/50 px-5 py-2 text-xs'>
        {confirming.value ? (
          <>
            <p>{t('confirmReset')}</p>
            <button
              ref={cancel}
              type='button'
              class='min-h-7 underline'
              onClick={() => finishReset(false)}
            >
              {t('cancel')}
            </button>
            <button
              type='button'
              class='rounded-md bg-primary px-3 py-2 text-primary-foreground'
              onClick={() => finishReset(true)}
            >
              {t('confirm')}
            </button>
          </>
        ) : (
          <>
            <button
              type='button'
              ref={reset}
              class='min-h-7 font-medium hover:underline'
              onClick={() => {
                confirming.value = true
              }}
            >
              {t('restore')}
            </button>
            <span class='text-muted-foreground'>
              {t('author')}{' '}
              <a
                href='https://x.com/ruslangonzalez'
                target='_blank'
                rel='noopener noreferrer'
                class='inline-block min-h-6 content-center hover:underline'
              >
                Ruslan Gonzalez
              </a>
            </span>
          </>
        )}
      </footer>
    </main>
  )
}
