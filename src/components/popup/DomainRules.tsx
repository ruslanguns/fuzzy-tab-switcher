import { useSignal } from '@preact/signals'
import { useRef } from 'preact/hooks'
import { domainName, type Preferences } from '../../core/preferences'
import { t } from '../../i18n'

type RulesProps = {
  preferences: Preferences
  change: (patch: Partial<Preferences>) => void
  aliases?: boolean
}

export function DomainRules({
  preferences,
  change,
  aliases = false,
}: RulesProps) {
  const domainInput = useRef<HTMLInputElement>(null)
  const nameInput = useRef<HTMLInputElement>(null)
  const error = useSignal<'duplicate' | 'addAlias' | 'invalidDomain' | null>(
    null,
  )
  const entries = aliases
    ? preferences.aliases.map((entry) => `${entry.name} → ${entry.domain}`)
    : preferences.excluded
  const focusInput = () => (nameInput.current ?? domainInput.current)?.focus()
  const add = () => {
    const domain = domainName(domainInput.current?.value ?? '')
    const name = nameInput.current?.value.trim().toLowerCase() ?? ''
    if (aliases && (!name || /\s/.test(name))) {
      error.value = 'addAlias'
      nameInput.current?.focus()
      return
    }
    if (!domain) {
      error.value = 'invalidDomain'
      domainInput.current?.focus()
      return
    }
    if (
      aliases
        ? preferences.aliases.some((entry) => entry.name === name)
        : entries.includes(domain)
    ) {
      error.value = 'duplicate'
      return
    }
    if (aliases) change({ aliases: [...preferences.aliases, { name, domain }] })
    else change({ excluded: [...preferences.excluded, domain] })
    error.value = null
    if (domainInput.current) domainInput.current.value = ''
    if (nameInput.current) nameInput.current.value = ''
    focusInput()
  }
  const remove = (index: number) => {
    if (aliases)
      change({ aliases: preferences.aliases.filter((_, i) => i !== index) })
    else
      change({ excluded: preferences.excluded.filter((_, i) => i !== index) })
    focusInput()
  }
  const title = t(aliases ? 'aliasTitle' : 'excludeTitle')
  return (
    <form
      aria-label={title}
      class='space-y-2 py-3'
      onSubmit={(event) => {
        event.preventDefault()
        add()
      }}
    >
      <h2 class='font-medium'>{title}</h2>
      <p class='text-xs text-muted-foreground'>
        {t(aliases ? 'aliasHelp' : 'excludeHelp')}
      </p>
      <div class='flex flex-wrap gap-2 text-xs'>
        {aliases && (
          <input
            ref={nameInput}
            aria-label={t('alias')}
            placeholder={t('alias')}
            maxLength={40}
            class='w-20 min-w-0 grow rounded-md border border-border bg-secondary/50 px-2 py-2 placeholder:text-muted-foreground'
          />
        )}
        <input
          ref={domainInput}
          dir='ltr'
          aria-label={t('domain')}
          placeholder='example.org'
          maxLength={253}
          spellcheck={false}
          autoComplete='off'
          class='min-w-0 flex-[3_1_9rem] rounded-md border border-border bg-secondary/50 px-2 py-2 placeholder:text-muted-foreground'
        />
        <button
          type='submit'
          class='rounded-md bg-primary px-3 py-2 font-medium text-primary-foreground'
        >
          {t('add')}
        </button>
      </div>
      {error.value && (
        <p role='alert' class='text-xs'>
          {t(error.value)}
        </p>
      )}
      {entries.length > 0 && (
        <ul class='flex flex-wrap gap-1.5'>
          {entries.map((entry, index) => (
            <li
              class='flex max-w-full items-center gap-1 rounded bg-muted ps-2 text-xs'
              key={entry}
            >
              <bdi class='break-all'>{entry}</bdi>
              <button
                type='button'
                class='h-7 w-7 shrink-0 text-base'
                aria-label={t('remove', entry)}
                onClick={() => remove(index)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  )
}
