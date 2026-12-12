import { useSignal } from '@preact/signals'
import { useLayoutEffect, useRef } from 'preact/hooks'
import {
  type BindingName,
  type Bindings,
  parseShortcut,
  sameShortcut,
} from '../../core/shortcuts'
import { t } from '../../i18n'
import { ChoiceGroup } from './ChoiceGroup'
import { Shortcut } from './CommandHelp'

export type ShortcutControls = {
  mac: boolean
  demo?: boolean
  manage?: () => Promise<
    'firefoxShortcuts' | 'chromiumShortcuts' | 'safariShortcuts' | null
  >
  save?: (name: BindingName, shortcut: string) => Promise<void>
}

const labels = { toggle: 'openClose', quickSwitch: 'back' } as const
const primary =
  'min-h-8 rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground disabled:opacity-60'

export function ShortcutEditor({
  localBindings = [],
  shortcuts,
  shortcutControls: { mac, save, manage, demo },
}: {
  localBindings?: string[]
  shortcuts: Bindings
  shortcutControls: ShortcutControls
}) {
  const editing = useSignal<BindingName | null>(null)
  const modifier = useSignal('')
  const letter = useSignal('')
  const message = useSignal<Parameters<typeof t>[0] | null>(null)
  const pending = useSignal(false)
  const input = useRef<HTMLInputElement>(null)
  const opener = useRef<HTMLButtonElement | null>(null)
  const ctrl = mac ? 'Command' : 'Ctrl'
  const modifiers = ['Alt', ctrl, 'Alt+Shift', `${ctrl}+Shift`]
  if (demo && mac) modifiers.push('Alt+Command')
  const current = editing.value
  const finish = () => {
    const trigger = opener.current
    editing.value = null
    requestAnimationFrame(() => trigger?.focus())
  }
  useLayoutEffect(() => {
    if (!current) return
    input.current?.select()
    const cancelEdit = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented)
        return
      event.preventDefault()
      if (!pending.value) {
        message.value = null
        finish()
      }
    }
    document.addEventListener('keydown', cancelEdit)
    return () => document.removeEventListener('keydown', cancelEdit)
  }, [current])
  const submit = async () => {
    if (!current || !save || pending.value) return
    if (!/^[a-z0-9]$/i.test(letter.value)) {
      message.value = 'shortcutInvalid'
      input.current?.select()
      return
    }
    const value = `${modifier.value}+${letter.value.toUpperCase()}`
    const other = current === 'toggle' ? 'quickSwitch' : 'toggle'
    if (
      [
        shortcuts[other],
        ...localBindings.map((local) => parseShortcut(local, mac)),
      ].some((binding) => sameShortcut(binding, parseShortcut(value, mac)))
    ) {
      message.value = 'shortcutDuplicate'
      input.current?.select()
      return
    }
    pending.value = true
    message.value = null
    try {
      await save(current, value)
      message.value = demo ? 'shortcutPreview' : 'shortcutSaved'
      finish()
    } catch {
      message.value = 'shortcutFailed'
    } finally {
      pending.value = false
    }
  }
  return (
    <div class='space-y-2'>
      <p class='text-xs leading-relaxed text-muted-foreground'>
        {t(
          demo
            ? 'shortcutDemo'
            : save
              ? 'shortcutHelp'
              : manage
                ? 'keyboardHelp'
                : 'safariShortcuts',
        )}
      </p>
      {(['toggle', 'quickSwitch'] as const).map((name) => {
        const binding = shortcuts[name]
        const label = t(labels[name])
        return (
          <div
            key={name}
            class='flex flex-wrap items-center justify-between gap-2'
          >
            <Shortcut shortcut={binding} label={label} />
            {save && binding !== undefined && (
              <button
                type='button'
                name={name}
                aria-label={`${t('editShortcut')} · ${label}`}
                aria-expanded={current === name}
                disabled={pending.value}
                class='min-h-8 rounded-md bg-muted px-3 text-xs font-medium text-match hover:underline'
                onClick={(event) => {
                  message.value = null
                  if (current === name) {
                    finish()
                    return
                  }
                  opener.current = event.currentTarget
                  const initial = modifiers.find((value) =>
                    sameShortcut(
                      binding,
                      parseShortcut(`${value}+${binding?.key}`, mac),
                    ),
                  )
                  modifier.value = initial ?? 'Alt'
                  letter.value =
                    initial && binding && /^[a-z0-9]$/i.test(binding.key)
                      ? binding.key.toUpperCase()
                      : ''
                  editing.value = name
                }}
              >
                {t('editShortcut')}
              </button>
            )}
          </div>
        )
      })}
      {current && (
        <form
          aria-label={t(labels[current])}
          class='rounded-lg border border-border p-3 text-xs'
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
        >
          <fieldset disabled={pending.value} class='min-w-0'>
            <legend class='font-semibold'>{t(labels[current])}</legend>
            <ChoiceGroup
              name='modifier'
              label={t('shortcutModifier')}
              value={modifier.value}
              options={modifiers}
              format={(value) => value}
              onChange={(value) => {
                modifier.value = value
                message.value = null
              }}
            />
            <div class='flex flex-wrap items-center gap-2'>
              <label class='me-auto flex items-center gap-2'>
                {t('shortcutKey')}
                <input
                  ref={input}
                  name='shortcutKey'
                  class='w-10 rounded-md border border-muted-foreground bg-background py-1.5 text-center font-medium uppercase'
                  value={letter.value}
                  maxLength={1}
                  autoComplete='off'
                  onFocus={(event) => event.currentTarget.select()}
                  onInput={(event) => {
                    letter.value = event.currentTarget.value
                    message.value = null
                  }}
                />
              </label>
              <button
                type='button'
                class='min-h-8 px-1 underline'
                onClick={() => {
                  message.value = null
                  finish()
                }}
              >
                {t('cancel')}
              </button>
              <button type='submit' class={primary}>
                {t(
                  pending.value
                    ? 'saving'
                    : demo
                      ? 'tryShortcut'
                      : 'saveShortcut',
                )}
              </button>
            </div>
          </fieldset>
        </form>
      )}
      <output class='block text-xs empty:hidden'>
        {message.value && t(message.value)}
      </output>
      {manage && !current && (
        <button
          type='button'
          class={primary}
          onClick={async () => {
            message.value = await manage()
          }}
        >
          {t('manageShortcuts')}
        </button>
      )}
    </div>
  )
}
