import { t } from '../../i18n'
import { FilterIcon, SettingsIcon } from './Icons'

export function Shortcut({ shortcut, label }) {
  return (
    <div class='flex flex-wrap items-center gap-1.5'>
      {shortcut ? (
        <span dir='ltr' class='flex flex-wrap items-center gap-1'>
          <span class='sr-only'>
            {[...shortcut.modifiers, shortcut.labels.at(-1)].join(' + ')}
          </span>
          <span aria-hidden='true' class='flex flex-wrap items-center gap-1'>
            {shortcut.labels.map((key) => (
              <kbd
                key={key}
                class='rounded-md border border-foreground/10 bg-muted px-1.5 py-0.5 font-sans text-[0.6875rem] font-medium text-foreground shadow-sm'
              >
                {key}
              </kbd>
            ))}
          </span>
        </span>
      ) : (
        <span class='font-medium text-foreground'>
          {t(shortcut === null ? 'unassigned' : 'unavailable')}
        </span>
      )}
      <span>{label}</span>
    </div>
  )
}

const keycap =
  'rounded border border-border bg-background px-1.5 py-0.5 font-sans text-[0.6875rem] font-semibold text-muted-foreground'
const footerButton =
  'flex min-h-8 items-center gap-1.5 rounded-lg px-2 font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring'
export function CommandHelp({
  onSettings,
  showShortcuts,
  onActions,
  onFilters,
  actionShortcut,
  marked = 0,
}) {
  return (
    <footer class='@container flex shrink-0 flex-wrap items-center gap-1 border-t border-border bg-secondary/40 px-2 py-1.5 text-xs text-muted-foreground'>
      <button
        type='button'
        class={footerButton}
        title={t('settings')}
        onClick={onSettings}
      >
        <SettingsIcon />
        <span class='@max-[26rem]:sr-only'>{t('settings')}</span>
      </button>
      {showShortcuts && (
        <span class='ms-1 hidden items-center gap-1 @min-[25rem]:flex'>
          <kbd class={keycap}>↑</kbd>
          <kbd class={keycap}>↓</kbd>
          {t('navigate')}
        </span>
      )}
      <button
        type='button'
        class={`${footerButton} ms-auto text-foreground`}
        onClick={onFilters}
        name='filters'
      >
        <FilterIcon />
        {t('filters')}
        {showShortcuts && <kbd class={keycap}>:</kbd>}
      </button>
      <button
        type='button'
        name='actions'
        onClick={onActions}
        class={`${footerButton} bg-selection text-match`}
      >
        {t('actions')}
        {marked > 0 && ` · ${marked}`}
        {showShortcuts &&
          (actionShortcut?.labels ?? ['>']).map((key) => (
            <kbd key={key} class={keycap}>
              {key === 'Period' ? '.' : key}
            </kbd>
          ))}
      </button>
    </footer>
  )
}
