import { useEffect, useRef } from 'preact/hooks'
import { t } from '../../i18n'
import { TabItem } from './TabItem'

export function TabList({
  results,
  selectedIndex,
  onSelect,
  onHover,
  preferences,
}) {
  const selectedRef = useRef(null)
  const activeId = results[selectedIndex]?.tab.id

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: 'nearest' })
  }, [activeId, selectedIndex])

  return (
    <>
      <div
        id='tabs'
        role='listbox'
        aria-label={t('results')}
        hidden={!results.length}
        class='@container min-h-0 space-y-0.5 overflow-y-auto p-2'
      >
        {results.map((result, index) => (
          <TabItem
            key={result.tab.id}
            ref={index === selectedIndex ? selectedRef : null}
            result={result}
            preferences={preferences}
            isSelected={index === selectedIndex}
            onClick={() => onSelect(result)}
            onMouseMove={() => onHover(index)}
          />
        ))}
      </div>
      {!results.length && (
        <div
          aria-hidden='true'
          class='py-10 text-center text-sm text-muted-foreground'
        >
          {t('noTabs')}
        </div>
      )}
    </>
  )
}
