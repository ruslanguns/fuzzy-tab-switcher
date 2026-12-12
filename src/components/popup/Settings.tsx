import { useSignal } from '@preact/signals'
import { useLayoutEffect, useRef } from 'preact/hooks'
import type { Filter } from '../../core/actions'
import { defaults, type Preferences } from '../../core/preferences'
import type { readShortcuts } from '../../core/shortcuts'
import type { usePreferences } from '../../hooks/usePreferences'
import { t } from '../../i18n'
import { ChoiceGroup } from './ChoiceGroup'
import { DomainRules } from './DomainRules'
import { BackIcon } from './Icons'
import { LocalShortcuts } from './LocalShortcuts'
import { SettingToggle } from './SettingToggle'
import { type ShortcutControls, ShortcutEditor } from './ShortcutEditor'

type SettingsProps = {
  filters: Filter[]
  preferences: Preferences
  change: (patch: Partial<Preferences>) => void
  shortcuts: ReturnType<typeof readShortcuts>
  status: ReturnType<typeof usePreferences>['status']['value']
  initialPage?: (typeof pages)[number]
  shortcutControls: ShortcutControls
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
type Toggle =
  | (typeof appearanceToggles)[number]
  | 'tabNavigation'
  | 'wrapNavigation'
  | 'typos'
  | 'ignoreTracking'

export function Settings({
  filters,
  preferences,
  change,
  shortcuts,
  status,
  initialPage = 'appearance',
  shortcutControls,
  onBack,
}: SettingsProps) {
  const page = useSignal(initialPage)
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
    <SettingToggle
      key={key}
      name={key}
      label={t(key)}
      checked={preferences[key]}
      onChange={(checked) => change({ [key]: checked })}
    />
  )
  const choices = <
    K extends
      | 'theme'
      | 'language'
      | 'scope'
      | 'order'
      | 'ranking'
      | 'recentScope'
      | 'engine',
  >(
    key: K,
    options: Preferences[K][],
  ) => (
    <ChoiceGroup
      name={key}
      label={t(key === 'language' ? 'displayLanguage' : key)}
      value={preferences[key]}
      options={options}
      format={(option) =>
        option === 'en' ? 'English' : option === 'es' ? 'Español' : t(option)
      }
      onChange={(value) => change({ [key]: value })}
    />
  )
  const filterToggle = (filter: Filter) => (
    <SettingToggle
      key={filter}
      name={filter}
      label={`:${filter} · ${t(filter)}`}
      checked={preferences.initialFilters.includes(filter)}
      onChange={(checked) => {
        const previous = preferences.initialFilters.filter(
          (v) =>
            v !== filter &&
            !(
              checked &&
              ((filter === 'here' && v === 'other') ||
                (filter === 'other' && v === 'here'))
            ),
        )
        change({ initialFilters: checked ? [...previous, filter] : previous })
      }}
    />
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
          <BackIcon />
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
            {choices('theme', ['system', 'light', 'dark'])}
            {choices('language', ['auto', 'en', 'es'])}
            <div class='mt-2 border-t border-border pt-2'>
              {appearanceToggles.map(toggle)}
            </div>
          </>
        )}
        {page.value === 'searchPrefs' && (
          <>
            {choices('scope', ['all', 'current'])}
            {choices('order', ['recent', 'browser'])}
            {choices('ranking', ['relevance', 'recent', 'frequent'])}
            {choices('recentScope', ['all', 'current'])}
            {toggle('typos')}
            {toggle('ignoreTracking')}
            <div class='mt-2 divide-y divide-border border-t border-border'>
              <DomainRules aliases preferences={preferences} change={change} />
              <DomainRules preferences={preferences} change={change} />
            </div>
            <h2 class='mt-4 font-semibold'>{t('initialFilters')}</h2>
            {filters.map(filterToggle)}
            {choices('engine', ['off', 'duckduckgo', 'google', 'bing'])}
            <p class='pb-2 text-xs text-muted-foreground'>{t('webHelp')}</p>
          </>
        )}
        {page.value === 'keyboard' && (
          <>
            <div class='border-b border-border py-2'>
              <ShortcutEditor
                localBindings={Object.values(preferences.bindings)}
                shortcuts={shortcuts}
                shortcutControls={shortcutControls}
              />
            </div>
            {toggle('tabNavigation')}
            {toggle('wrapNavigation')}
            <p class='text-xs leading-relaxed text-muted-foreground'>
              {t('instructions')}
            </p>
            <LocalShortcuts
              preferences={preferences}
              shortcuts={shortcuts}
              change={change}
              mac={shortcutControls.mac}
            />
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
