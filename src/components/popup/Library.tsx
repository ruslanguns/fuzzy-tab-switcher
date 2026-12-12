import { useSignal } from '@preact/signals'
import { useEffect, useRef } from 'preact/hooks'
import {
  addresses,
  type Link,
  type Services,
  type Source,
  type Workspace,
  webUrl,
} from '../../core/library'
import type { Preferences } from '../../core/preferences'
import type { Tab } from '../../core/tabList'
import { useChoiceNavigation } from '../../hooks/useChoiceNavigation'
import { t } from '../../i18n'
import { chip, hint, inputStyle, Panel, primary, row } from './Panel'

type Props = { services: Services; back: () => void }
export function Library({
  services,
  back,
  initial,
  engine,
  wrap,
  settings,
}: Props & {
  initial?: { source: Source | 'web'; text: string }
  wrap: boolean
  engine: Preferences['engine']
  settings: () => void
}) {
  const active = useSignal<Source | 'web'>(
    initial?.source ?? services.available[0] ?? 'web',
  )
  const query = useSignal(initial?.text ?? '')
  const granted = useSignal(false)
  const pending = useSignal(false)
  const error = useSignal(false)
  const links = useSignal<Link[]>([])
  const refresh = useSignal(0)
  const source = active.value
  const text = query.value
  const { index, select, navigate, current } = useChoiceNavigation(
    links.value.length,
    wrap,
  )
  const selected = links.value[index]
  const search = useRef<HTMLInputElement>(null)
  useEffect(() => {
    search.current?.focus()
  }, [source, granted.value])
  const clear = () => {
    select(0)
    links.value = []
    granted.value = false
    refresh.value++
  }
  useEffect(() => services.listen(clear), [services])
  useEffect(() => {
    let valid = true
    let timer: ReturnType<typeof setTimeout>
    error.value = false
    links.value = []
    if (source === 'web' || !services.available.includes(source)) return
    pending.value = true
    services
      .allowed(source)
      .then((allowed) => {
        if (!valid) return
        granted.value = allowed
        if (!allowed) {
          pending.value = false
          return
        }
        timer = setTimeout(async () => {
          try {
            const items = await services.lookup(source, text)
            if (valid) links.value = items
          } catch {
            if (valid) error.value = true
          } finally {
            if (valid) pending.value = false
          }
        }, 120)
      })
      .catch(() => {
        if (valid) {
          error.value = true
          pending.value = false
        }
      })
    return () => {
      valid = false
      clearTimeout(timer)
    }
  }, [source, text, refresh.value, services])
  async function permission() {
    if (source === 'web') return
    pending.value = true
    try {
      if (!(await services.permission(source, !granted.value)))
        throw new Error('Denied')
      clear()
    } catch {
      error.value = true
    } finally {
      pending.value = false
    }
  }
  async function open(link: Link) {
    try {
      await services.open(link)
      back()
    } catch {
      error.value = true
    }
  }
  const url = webUrl(engine, text)
  const field = (
    <input
      ref={search}
      type='text'
      {...(source === 'web'
        ? {}
        : {
            role: 'combobox',
            'aria-expanded': !!selected,
            'aria-controls': 'links',
            'aria-autocomplete': 'list' as const,
            'aria-activedescendant': selected ? `link-${index}` : undefined,
          })}
      autoComplete='off'
      spellcheck={false}
      aria-label={t(source)}
      placeholder={t(source)}
      class={inputStyle}
      value={text}
      onKeyDown={(event) => {
        if (source === 'web' || event.isComposing || navigate(event)) return
        if (event.key === 'Enter' && selected) {
          event.preventDefault()
          if (!event.repeat) open(selected)
        }
      }}
      onInput={(e) => {
        select(0)
        links.value = []
        query.value = e.currentTarget.value
      }}
    />
  )
  return (
    <Panel title={t('sources')} back={back}>
      <div class='flex flex-wrap gap-2'>
        {[...services.available, 'web' as const].map((key) => (
          <button
            type='button'
            class={chip}
            key={key}
            aria-pressed={key === source}
            onClick={() => {
              if (source === key) return
              clear()
              query.value = ''
              pending.value = false
              active.value = key
            }}
          >
            {t(key)}
          </button>
        ))}
      </div>
      {source === 'web' ? (
        <>
          <p class={hint}>{t('webHelp')}</p>
          {engine === 'off' ? (
            <button type='button' class={chip} onClick={settings}>
              {t('engine')}
            </button>
          ) : (
            <form
              class='space-y-3'
              onSubmit={(e) => {
                e.preventDefault()
                if (url) open({ url })
              }}
            >
              {field}
              <button type='submit' disabled={!url} class={primary}>
                {t('searchWith')} {t(engine)}
              </button>
            </form>
          )}
        </>
      ) : !services.available.includes(source) ? (
        <p>{t('unavailable')}</p>
      ) : (
        <>
          <p class={hint}>{t('sourceHelp')}</p>
          <button
            type='button'
            disabled={pending.value && !granted.value}
            class={chip}
            onClick={permission}
          >
            {granted.value ? t('revoke') : t('allow')} · {t(source)}
          </button>
          {granted.value && (
            <>
              {field}
              <output class={hint}>
                {pending.value
                  ? t('looking')
                  : links.value.length || t('noLinks')}
              </output>
              <div
                role='listbox'
                id='links'
                aria-label={t(source)}
                hidden={!selected}
              >
                {links.value.map((link, i) => (
                  <button
                    type='button'
                    key={link.sessionId ?? link.url}
                    class={`${row} aria-selected:bg-selection`}
                    ref={i === index ? current : null}
                    role='option'
                    tabIndex={-1}
                    id={`link-${i}`}
                    aria-selected={i === index}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseMove={(e) => {
                      if (e.movementX || e.movementY) select(i)
                    }}
                    onClick={() => open(link)}
                  >
                    <span class='min-w-0'>
                      <span class='block truncate font-medium'>
                        {link.title || link.url}
                      </span>
                      <span class='block truncate text-xs text-muted-foreground'>
                        {link.url}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
      {error.value && <p role='alert'>{t('permissionError')}</p>}
    </Panel>
  )
}

export function Spaces({
  services,
  back,
  tabs,
  windowId,
}: Props & { tabs: Tab[]; windowId?: number }) {
  const spaces = useSignal<Workspace[]>([])
  const name = useSignal('')
  const selected = useSignal<Workspace>()
  const deleting = useSignal(false)
  const busy = useSignal(false)
  const error = useSignal(false)
  const done = useSignal(false)
  async function run(operation?: () => Promise<void>) {
    if (busy.value) return
    busy.value = true
    error.value = false
    try {
      await operation?.()
      spaces.value = await services.load()
      selected.value = undefined
      if (operation) name.value = ''
      deleting.value = false
      done.value = !!operation
    } catch {
      error.value = true
    } finally {
      busy.value = false
    }
  }
  useEffect(() => {
    run()
  }, [])
  const space = selected.value
  const urls =
    space?.urls ?? (windowId == null ? [] : addresses(tabs, windowId))
  return (
    <Panel title={t('workspaces')} back={back}>
      <p class={hint}>{t('spaceHelp')}</p>
      <div class='flex flex-wrap gap-2'>
        <button
          type='button'
          class={chip}
          aria-pressed={!space}
          onClick={() => {
            selected.value = undefined
            deleting.value = false
            done.value = false
          }}
        >
          {t('newSpace')}
        </button>
        {spaces.value.map((item) => (
          <button
            type='button'
            class={`${chip} wrap-anywhere`}
            key={item.id}
            aria-pressed={space === item}
            onClick={() => {
              selected.value = item
              deleting.value = false
              done.value = false
            }}
          >
            {item.name} · {item.urls.length}
          </button>
        ))}
      </div>
      {!space && (
        <input
          class={inputStyle}
          aria-label={t('spaceName')}
          placeholder={t('spaceName')}
          maxLength={60}
          value={name.value}
          onInput={(e) => {
            name.value = e.currentTarget.value
            done.value = false
          }}
        />
      )}
      <h2 class='font-semibold'>
        {t('previewSpace')} · {urls.length}
      </h2>
      <ul class='max-h-44 overflow-y-auto rounded-lg bg-muted p-3 text-xs'>
        {urls.map((url) => (
          <li class='py-1 break-all' key={url}>
            {url}
          </li>
        ))}
      </ul>
      <div class='flex flex-wrap gap-2'>
        {space ? (
          deleting.value ? (
            <>
              <button
                type='button'
                class={chip}
                onClick={() => {
                  deleting.value = false
                }}
              >
                {t('cancel')}
              </button>
              <button
                type='button'
                class={primary}
                disabled={busy.value}
                onClick={() => run(() => services.forget(space.id))}
              >
                {t('confirmDelete')}
              </button>
            </>
          ) : (
            <>
              <button
                type='button'
                class={primary}
                disabled={busy.value}
                onClick={() => run(() => services.restore(urls))}
              >
                {t('restoreSpace')}
              </button>
              <button
                type='button'
                class={chip}
                onClick={() => {
                  deleting.value = true
                }}
              >
                {t('deleteSpace')}
              </button>
            </>
          )
        ) : (
          <button
            type='button'
            class={primary}
            disabled={!name.value.trim() || !urls.length || busy.value}
            onClick={() =>
              run(() =>
                services.save({
                  id: crypto.randomUUID(),
                  name: name.value.trim(),
                  urls,
                }),
              )
            }
          >
            {t('saveSpace')}
          </button>
        )}
      </div>
      {error.value && <p role='alert'>{t('actionError')}</p>}
      {done.value && <output>{t('done')}</output>}
    </Panel>
  )
}
