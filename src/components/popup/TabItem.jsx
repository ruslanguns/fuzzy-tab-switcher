import { useSignal } from '@preact/signals'
import { forwardRef } from 'preact/compat'
import { t } from '../../i18n'
import { AudioIcon, EnterIcon } from './Icons'

const HighlightedText = ({ text, matches }) => {
  if (!matches || matches.length === 0) return <span>{text}</span>

  const parts = []
  let lastIndex = 0

  for (let i = 0; i < matches.length; i++) {
    const index = matches[i]
    if (index > lastIndex) parts.push(text.slice(lastIndex, index))
    while (matches[i + 1] === matches[i] + 1) i++
    lastIndex = matches[i] + 1
    parts.push(
      <span key={index} class='font-bold text-match'>
        {text.slice(index, lastIndex)}
      </span>,
    )
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }

  return <span>{parts}</span>
}

const iconColors = [
  'bg-indigo-100 text-indigo-800',
  'bg-emerald-100 text-emerald-900',
  'bg-amber-100 text-amber-900',
  'bg-sky-100 text-sky-900',
  'bg-fuchsia-100 text-fuchsia-900',
]

export function SiteIcon({ src, host, compact }) {
  const failed = useSignal('')
  const name = host.replace(/^www\./, '') || host
  const color =
    iconColors[
      (name.charCodeAt(0) + (name.charCodeAt(1) || 0) + name.length) %
        iconColors.length
    ]
  const show = src && src !== failed.value
  return (
    <span
      aria-hidden='true'
      class={`grid shrink-0 place-items-center font-semibold ${compact ? 'size-6 rounded-md text-xs' : 'size-8 rounded-lg text-sm'} ${show ? 'bg-muted/70' : color}`}
    >
      {show ? (
        <img
          src={src}
          alt=''
          class={compact ? 'size-4' : 'size-5'}
          onError={() => {
            failed.value = src
          }}
        />
      ) : (
        String.fromCodePoint(name.codePointAt(0)).toUpperCase()
      )}
    </span>
  )
}

export const TabItem = forwardRef(
  (
    {
      result,
      isSelected,
      onClick,
      onMouseMove,
      preferences,
      marked,
      style,
      position,
      size,
    },
    ref,
  ) => {
    const { tab, displayUrl } = result

    const displayTitle = tab.title || t('untitled')

    return (
      <button
        ref={ref}
        style={style}
        aria-setsize={size}
        aria-posinset={position}
        type='button'
        id={`tab-${tab.id}`}
        role='option'
        aria-selected={isSelected}
        tabIndex={-1}
        onMouseDown={(event) => event.preventDefault()}
        onClick={onClick}
        onMouseMove={onMouseMove}
        class={`relative flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-start ${preferences.compact ? 'py-1' : 'py-2.5'} ${isSelected ? 'bg-selection before:absolute before:start-0 before:h-1/2 before:w-[3px] before:rounded-full before:bg-match' : 'hover:bg-muted'}`}
      >
        {marked && (
          <span class='text-match'>
            ✓<span class='sr-only'>{t('marked')}</span>
          </span>
        )}
        {preferences.showIcons && (
          <SiteIcon
            src={tab.favIconUrl}
            host={result.hostname || displayTitle}
            compact={preferences.compact}
          />
        )}
        <div class='min-w-0 flex-1'>
          <div dir='auto' class='truncate text-sm font-medium'>
            <HighlightedText
              text={displayTitle}
              matches={result.titleMatch?.matches || []}
            />
            {preferences.showIndicators && tab.audible && (
              <>
                <AudioIcon />
                <span class='sr-only'>{t('audible')}</span>
              </>
            )}
          </div>
          {preferences.showUrls && (
            <div
              dir='ltr'
              class='mt-0.5 truncate text-xs text-muted-foreground'
            >
              <HighlightedText
                text={displayUrl}
                matches={result.urlMatch?.matches || []}
              />
            </div>
          )}
        </div>
        {preferences.showIndicators &&
          (tab.pinned || tab.mutedInfo?.muted || tab.discarded) && (
            <span class='max-w-[30%] truncate text-xs text-muted-foreground'>
              {[
                tab.pinned && t('pinned'),
                tab.mutedInfo?.muted && t('muted'),
                tab.discarded && t('sleeping'),
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          )}
        {isSelected && (
          <span
            aria-hidden='true'
            class='hidden shrink-0 items-center gap-2 text-xs font-medium text-match @min-[22rem]:flex'
          >
            {t('select')}
            <kbd class='rounded-md border border-match/25 bg-background/50 px-1.5 py-1'>
              <EnterIcon />
            </kbd>
          </span>
        )}
      </button>
    )
  },
)
