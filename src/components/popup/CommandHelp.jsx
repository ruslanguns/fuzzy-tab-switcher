import { useSignal } from '@preact/signals'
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

export function ShortcutEditor({ shortcuts, onManageShortcuts }) {
  const hint = useSignal(null)
  return (
    <div class='space-y-4'>
      <div class='flex flex-wrap justify-between gap-3'>
        <Shortcut shortcut={shortcuts.toggle} label={t('openClose')} />
        <Shortcut shortcut={shortcuts.quickSwitch} label={t('back')} />
      </div>
      <p class='text-xs leading-relaxed text-muted-foreground'>
        {t('keyboardHelp')}
      </p>
      <button
        type='button'
        class='rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground'
        onClick={async () => {
          hint.value = await onManageShortcuts()
        }}
      >
        {t('manageShortcuts')}
      </button>
      <output class='block text-xs empty:hidden'>
        {hint.value && t(hint.value)}
      </output>
    </div>
  )
}

export function CommandHelp({ shortcuts, onSettings, showShortcuts }) {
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
    </footer>
  )
}
