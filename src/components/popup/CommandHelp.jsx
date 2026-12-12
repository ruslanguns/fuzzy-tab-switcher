import { t } from '../../i18n'
import { SettingsIcon } from './Icons'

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

export function CommandHelp({
  shortcuts,
  onSettings,
  showShortcuts,
  onActions,
  marked = 0,
}) {
  return (
    <footer class='flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border bg-secondary/40 px-4 py-2 text-xs text-muted-foreground'>
      {showShortcuts ? (
        <>
          <Shortcut shortcut={shortcuts.toggle} label={t('openClose')} />
          <Shortcut shortcut={shortcuts.quickSwitch} label={t('back')} />
        </>
      ) : (
        <span>Fuzzy Tab Switcher</span>
      )}
      <button
        type='button'
        class='flex min-h-7 items-center gap-1.5 rounded-md px-1 font-medium text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring'
        onClick={onSettings}
      >
        <SettingsIcon />
        {t('settings')}
      </button>
      <button
        type='button'
        name='actions'
        onClick={onActions}
        class='min-h-7 rounded-md bg-muted px-2 font-medium text-foreground hover:bg-selection focus-visible:outline-2 focus-visible:outline-ring'
      >
        {t('actions')}
        {marked > 0 && ` · ${marked}`}
      </button>
    </footer>
  )
}
