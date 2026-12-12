import { useSignal } from '@preact/signals'
import { type Action, actions } from '../../core/actions'
import type { Preferences } from '../../core/preferences'
import {
  type Bindings,
  parseShortcut,
  sameShortcut,
} from '../../core/shortcuts'
import { t } from '../../i18n'

type Props = {
  preferences: Preferences
  change: (patch: Partial<Preferences>) => void
  shortcuts: Bindings
  mac: boolean
}

export function LocalShortcuts({ preferences, change, shortcuts, mac }: Props) {
  const recording = useSignal<Action>()
  const problem = useSignal('')
  const update = (action: Action, combo: string) => {
    const parsed = parseShortcut(combo, mac)
    if (
      combo &&
      [
        ...Object.values(shortcuts),
        ...actions
          .filter((key) => key !== action)
          .map((key) => parseShortcut(preferences.bindings[key], mac)),
      ].some((binding) => sameShortcut(binding, parsed))
    ) {
      problem.value = t('shortcutDuplicate')
      return
    }
    change({ bindings: { ...preferences.bindings, [action]: combo } })
    recording.value = undefined
    problem.value = ''
  }
  return (
    <section class='mt-3 border-t border-border pt-3'>
      <h2 class='font-semibold'>{t('localKeys')}</h2>
      <p class='my-2 text-xs text-muted-foreground'>{t('localHelp')}</p>
      {actions.map((key) => {
        const label =
          key === 'actions' && preferences.tabMode === 'actions'
            ? t('alternateActions')
            : t(key)
        const active = recording.value === key
        const combo = preferences.bindings[key]
        return (
          <div
            key={key}
            class='flex flex-wrap items-center justify-between gap-2 py-1'
          >
            <span>{label}</span>
            <button
              type='button'
              class='rounded-md bg-muted px-3 py-1.5 text-xs'
              aria-label={`${label} · ${active ? t('recording') : combo || t('unassigned')}`}
              aria-pressed={active}
              onClick={(event) => {
                event.currentTarget.focus()
                recording.value = active ? undefined : key
                problem.value = ''
              }}
              onBlur={() => {
                recording.value = undefined
                problem.value = ''
              }}
              onKeyDown={(event) => {
                if (!active || event.isComposing || event.key === 'Tab') return
                event.preventDefault()
                if (event.key === 'Escape') {
                  recording.value = undefined
                  problem.value = ''
                  return
                }
                if (event.key === 'Backspace' || event.key === 'Delete')
                  return update(key, '')
                if (['Shift', 'Alt', 'Control', 'Meta'].includes(event.key))
                  return
                const command = mac ? event.metaKey : event.ctrlKey
                const letter = /^[a-z0-9]$/i.test(event.key)
                  ? event.key.toUpperCase()
                  : event.code.match(/^(?:Key|Digit)([A-Z0-9])$/)?.[1]
                const name =
                  letter ??
                  (
                    {
                      Space: 'Space',
                      Period: 'Period',
                      ArrowUp: 'Up',
                      ArrowDown: 'Down',
                    } as Record<string, string>
                  )[event.code]
                if (
                  command === event.altKey ||
                  (mac ? event.ctrlKey : event.metaKey) ||
                  !name
                ) {
                  problem.value = t('invalidCombo')
                  return
                }
                update(
                  key,
                  [
                    command ? 'Ctrl' : 'Alt',
                    event.shiftKey ? 'Shift' : '',
                    name,
                  ]
                    .filter(Boolean)
                    .join('+'),
                )
              }}
            >
              {active
                ? t('recording')
                : (parseShortcut(combo, mac)?.labels.join(' + ') ??
                  t('unassigned'))}
            </button>
            {active && problem.value && (
              <p role='alert' class='w-full text-xs'>
                {problem.value}
              </p>
            )}
          </div>
        )
      })}
    </section>
  )
}
