import type { ComponentChildren } from 'preact'
import { useLayoutEffect, useRef } from 'preact/hooks'
import { t } from '../../i18n'
import { BackIcon } from './Icons'

export function Panel({
  title,
  back,
  children,
}: {
  title: string
  back: () => void
  children: ComponentChildren
}) {
  const ref = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    ref.current?.focus()
  }, [title])
  return (
    <main class='settings @container flex max-h-[590px] w-[500px] max-w-full flex-col bg-background text-sm text-foreground'>
      <header class='flex shrink-0 items-center gap-2 border-b border-border px-3 py-2'>
        <button
          type='button'
          ref={ref}
          aria-label={t('returnSearch')}
          onClick={back}
          class='grid size-8 place-items-center rounded-md hover:bg-muted'
        >
          <BackIcon />
        </button>
        <h1 class='text-base font-semibold'>{title}</h1>
      </header>
      <div class='min-h-0 space-y-3 overflow-y-auto p-4'>{children}</div>
    </main>
  )
}
export const row =
  'flex w-full min-w-0 items-center justify-between gap-3 rounded-lg px-3 py-2 text-start hover:bg-muted focus-visible:bg-selection disabled:opacity-50'
export const chip =
  'rounded-lg bg-muted px-3 py-2 text-xs font-medium hover:bg-selection aria-pressed:bg-selection aria-pressed:text-match disabled:opacity-60'
export const primary =
  'rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60'
export const inputStyle =
  'w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground'
export const hint = 'text-xs leading-relaxed text-muted-foreground'
