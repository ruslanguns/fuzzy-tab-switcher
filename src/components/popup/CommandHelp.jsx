import { shortcutLabel } from '../../core/shortcuts'
import { t } from '../../i18n'
import { ActionIcon, SettingsIcon } from './Icons'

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

// Pointer clicks on hints and empty space should leave the caret in the
// current search field. Tab and keyboard activation still reach the buttons.
export function keepSearchFocus(event) {
  if (event.button !== 0) return
  event.preventDefault()
  event.currentTarget
    .closest('main')
    ?.querySelector('input[role=combobox]')
    ?.focus({ preventScroll: true })
}

export function Command({
  name,
  label,
  icon,
  keys,
  onClick,
  buttonRef,
  accent = false,
  marked = 0,
}) {
  const title = keys ? `${label} (${keys})` : label
  const content = (
    <>
      {icon}
      <span class='sr-only'>{label}</span>
      {marked > 0 && (
        <span class='font-semibold text-match'>
          <span class='sr-only'>{t('marked')} </span>
          {marked}
        </span>
      )}
      {keys && (
        <kbd dir='ltr' class='font-sans text-xs font-semibold tracking-wide'>
          {keys}
        </kbd>
      )}
    </>
  )
  const layout =
    'inline-flex min-h-8 items-center justify-center gap-1 whitespace-nowrap [&_svg]:size-4.5'
  if (!onClick)
    return (
      <span
        class={`${layout} text-foreground [&_svg]:text-muted-foreground`}
        title={title}
      >
        {content}
      </span>
    )
  return (
    <button
      type='button'
      name={name}
      ref={buttonRef}
      title={title}
      onClick={onClick}
      class={`${layout} popup-command min-w-8 cursor-pointer rounded-[10px] px-2 hover:outline-1 hover:outline-control-border focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring ${accent ? 'bg-selection/75 text-match' : 'bg-secondary/65 text-foreground'}`}
    >
      {content}
    </button>
  )
}

export function CommandHelp({
  onSettings,
  showShortcuts,
  onActions,
  shortcuts,
  settingsShortcut,
  actionShortcut,
  marked = 0,
}) {
  const globals = ['toggle', 'quickSwitch'].filter((key) => shortcuts[key])
  return (
    <footer
      onPointerDown={keepSearchFocus}
      class='popup-bar @container flex shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-0.5 border-t border-border/70 px-2.5 py-1 text-xs text-muted-foreground'
    >
      <span
        class='me-auto text-[0.6875rem] leading-5'
        title={`${t('author')} Ruslan Gonzalez`}
      >
        © Ruslan Gonzalez
      </span>
      {showShortcuts && globals.length > 0 && (
        <div class='flex flex-wrap items-center gap-x-2 @min-[26rem]:gap-x-2.5 @min-[26rem]:after:h-5 @min-[26rem]:after:border-e @min-[26rem]:after:border-border'>
          {globals.map((key) => (
            <Command
              key={key}
              label={t(key)}
              icon={<ActionIcon action={key} />}
              keys={shortcutLabel(shortcuts[key])}
            />
          ))}
        </div>
      )}
      <div class='flex flex-wrap items-center gap-1.5 @max-[22rem]:[&_kbd]:sr-only'>
        <Command
          name='settings'
          label={t('settings')}
          icon={<SettingsIcon />}
          keys={showShortcuts && shortcutLabel(settingsShortcut)}
          onClick={onSettings}
        />
        <Command
          name='actions'
          accent
          label={t('actions')}
          icon={<ActionIcon action='actions' />}
          keys={showShortcuts && (shortcutLabel(actionShortcut) || '>')}
          marked={marked}
          onClick={onActions}
        />
      </div>
    </footer>
  )
}
