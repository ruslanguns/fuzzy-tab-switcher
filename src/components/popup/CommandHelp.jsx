import { Fragment } from 'preact'
import { t } from '../../i18n'

const MODIFIER_SYMBOLS = {
  Alt: '⌥',
  Command: '⌘',
  Shift: '⇧',
  Ctrl: '⌃',
}

const MODIFIER_ORDER = ['⇧', '⌘', '⌥', '⌃']

function parseShortcutKeys(shortcut, isMac) {
  if (!shortcut) return []

  if (shortcut.includes('+')) {
    return shortcut.split('+').map((key) => {
      return isMac && MODIFIER_SYMBOLS[key] ? MODIFIER_SYMBOLS[key] : key
    })
  }

  const keys = []
  let remaining = shortcut

  while (remaining) {
    const modifier = MODIFIER_ORDER.find((mod) => remaining.startsWith(mod))
    if (modifier) {
      keys.push(modifier)
      remaining = remaining.slice(modifier.length)
    } else {
      keys.push(remaining)
      break
    }
  }

  return keys
}

function ShortcutKeys({ shortcut, isMac, prefix }) {
  const keys = parseShortcutKeys(shortcut, isMac)
  const keyOccurrences = new Map()

  return (
    <>
      {keys.map((key, index) => {
        const occurrence = keyOccurrences.get(key) ?? 0
        keyOccurrences.set(key, occurrence + 1)

        return (
          <Fragment key={`${prefix}-${key}-${occurrence}`}>
            <kbd class='pointer-events-none inline-flex h-5 items-center gap-1 rounded border border-border bg-muted px-1.5 font-mono opacity-100'>
              <span>{key}</span>
            </kbd>
            {index < keys.length - 1 && <span>+</span>}
          </Fragment>
        )
      })}
    </>
  )
}

function ThemeIcon({ theme }) {
  const iconProps = {
    xmlns: 'http://www.w3.org/2000/svg',
    width: '14',
    height: '14',
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '2',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  }

  if (theme === 'light') {
    return (
      <svg aria-hidden='true' {...iconProps}>
        <circle cx='12' cy='12' r='4' />
        <path d='M12 2v2' />
        <path d='M12 20v2' />
        <path d='m4.93 4.93 1.41 1.41' />
        <path d='m17.66 17.66 1.41 1.41' />
        <path d='M2 12h2' />
        <path d='M20 12h2' />
        <path d='m6.34 17.66-1.41 1.41' />
        <path d='m19.07 4.93-1.41 1.41' />
      </svg>
    )
  }

  if (theme === 'dark') {
    return (
      <svg aria-hidden='true' {...iconProps}>
        <path d='M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z' />
      </svg>
    )
  }

  return (
    <svg aria-hidden='true' {...iconProps}>
      <rect width='18' height='12' x='3' y='4' rx='2' ry='2' />
      <line x1='2' x2='22' y1='20' y2='20' />
    </svg>
  )
}

export function CommandHelp({ theme, onToggleTheme, shortcuts }) {
  const { isMac, toggle, quickSwitch } = shortcuts
  const themeLabel = t('theme', t(theme))

  return (
    <div class='flex flex-col shrink-0'>
      <div class='flex flex-wrap items-center justify-between gap-2 border-t border-border bg-secondary/50 px-3 py-1.5 text-xs text-muted-foreground'>
        {toggle && (
          <div class='flex items-center gap-2' title={t('toggle')}>
            <ShortcutKeys shortcut={toggle} isMac={isMac} prefix='toggle' />
            <span>{t('openClose')}</span>
          </div>
        )}
        {quickSwitch && (
          <div class='flex items-center gap-2' title={t('quickSwitch')}>
            <ShortcutKeys shortcut={quickSwitch} isMac={isMac} prefix='quick' />
            <span>{t('back')}</span>
          </div>
        )}
        <button
          type='button'
          onClick={onToggleTheme}
          aria-label={themeLabel}
          title={themeLabel}
          class='flex h-7 w-7 items-center justify-center rounded hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring'
        >
          <ThemeIcon theme={theme} />
        </button>
      </div>
      <div class='flex justify-center border-t border-border py-2 text-xs text-muted-foreground'>
        <span>
          {t('author')}{' '}
          <a
            href='https://x.com/ruslangonzalez'
            target='_blank'
            rel='noopener noreferrer'
            class='hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring'
          >
            Ruslan Gonzalez
          </a>
        </span>
      </div>
    </div>
  )
}
