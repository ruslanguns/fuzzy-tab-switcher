import { forwardRef } from 'preact/compat'
import { t } from '../../i18n'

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

export const TabItem = forwardRef(
  ({ result, isSelected, onClick, onMouseMove }, ref) => {
    const { tab, displayUrl } = result

    const displayTitle = tab.title || t('untitled')

    return (
      <button
        ref={ref}
        type='button'
        id={`tab-${tab.id}`}
        role='option'
        aria-selected={isSelected}
        tabIndex={-1}
        onMouseDown={(event) => event.preventDefault()}
        onClick={onClick}
        onMouseMove={onMouseMove}
        class={`flex w-full cursor-pointer items-center gap-2 border-b border-border px-3 py-2 transition-colors text-start last:border-b-0 ${isSelected ? 'bg-selection outline-2 -outline-offset-2 outline-match' : 'hover:bg-muted'} `}
      >
        <img
          src={
            tab.favIconUrl ||
            'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>'
          }
          alt=''
          class='h-4 w-4 shrink-0 drop-shadow-sm'
        />
        <div class='min-w-0 flex-1'>
          <div dir='auto' class='mb-0.5 truncate text-xs font-medium'>
            <HighlightedText
              text={displayTitle}
              matches={result.titleMatch?.matches || []}
            />
            {tab.audible && (
              <>
                <span aria-hidden='true'> 🔊</span>
                <span class='sr-only'>{t('audible')}</span>
              </>
            )}
          </div>
          <div dir='ltr' class='truncate text-xs text-muted-foreground'>
            <HighlightedText
              text={displayUrl}
              matches={result.urlMatch?.matches || []}
            />
          </div>
        </div>
      </button>
    )
  },
)
