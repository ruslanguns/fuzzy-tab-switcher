import { useSignal } from '@preact/signals'
import { useLayoutEffect, useRef } from 'preact/hooks'
import { t } from '../../i18n'
import { TabItem } from './TabItem'

export function TabList({
  results,
  selectedIndex,
  onSelect,
  onHover,
  preferences,
  source,
  hasFilters,
  marked,
  onMark,
}) {
  const selectedRef = useRef(null)
  const activeId = results[selectedIndex]?.tab.id
  const first = useSignal(0)
  const virtual = results.length > 100
  const height = preferences.compact
    ? preferences.showUrls
      ? 3
      : 2.25
    : preferences.showUrls
      ? 3.75
      : 3.375
  const start = virtual ? Math.min(first.value, results.length - 40) : 0
  const indices = Array.from(
    { length: virtual ? 40 : results.length },
    (_, i) => start + i,
  )
  // Keep the active descendant in the accessibility tree during pointer scrolling.
  if (virtual && !indices.includes(selectedIndex)) indices.push(selectedIndex)
  useLayoutEffect(() => {
    selectedRef.current?.scrollIntoView({ block: 'nearest' })
  }, [activeId, selectedIndex, virtual, height])
  const rows = indices.map((index) => {
    const result = results[index]
    return (
      <TabItem
        key={result.tab.id}
        ref={index === selectedIndex ? selectedRef : null}
        result={result}
        preferences={preferences}
        isSelected={index === selectedIndex}
        marked={marked?.has(result.tab.id)}
        position={index + 1}
        size={results.length}
        style={
          virtual
            ? {
                position: 'absolute',
                top: `${index * height}rem`,
                height: `${height - 0.125}rem`,
              }
            : undefined
        }
        onClick={(event) =>
          event.ctrlKey || event.metaKey ? onMark(result.tab) : onSelect(result)
        }
        onMouseMove={(event) => {
          if (event.movementX || event.movementY) onHover(index)
        }}
      />
    )
  })
  return (
    <>
      <div
        id='tabs'
        role='listbox'
        aria-label={t('results')}
        hidden={!results.length}
        onScroll={(event) => {
          if (!virtual) return
          const rem = Number.parseFloat(
            getComputedStyle(document.documentElement).fontSize,
          )
          first.value = Math.max(
            0,
            Math.floor(event.currentTarget.scrollTop / (height * rem)) - 6,
          )
        }}
        class='@container min-h-0 space-y-0.5 overflow-y-auto p-2'
      >
        {virtual ? (
          <div
            role='presentation'
            class='relative'
            style={{ height: `${results.length * height}rem` }}
          >
            {rows}
          </div>
        ) : (
          rows
        )}
      </div>
      {!results.length && !source && (
        <div
          aria-hidden='true'
          class='py-10 text-center text-sm text-muted-foreground'
        >
          {t('noTabs')}
          {hasFilters && <p class='mt-2 text-xs'>{t('clearFilterHelp')}</p>}
        </div>
      )}
    </>
  )
}
