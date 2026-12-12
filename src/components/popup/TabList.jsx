import { useEffect, useRef } from 'preact/hooks'
import { t } from '../../i18n'
import { TabItem } from './TabItem'

export function TabList({ results, selectedIndex, onSelect, onHover }) {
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
        class='min-h-0 overflow-y-auto'
      >
        {results.map((result, index) => (
          <TabItem
            key={result.tab.id}
            ref={index === selectedIndex ? selectedRef : null}
            result={result}
            isSelected={index === selectedIndex}
            onClick={() => onSelect(result)}
            onMouseMove={() => onHover(index)}
          />
        ))}
      </div>
      {!results.length && (
        <div aria-hidden='true' class='py-10 text-center text-muted-foreground'>
          {t('noTabs')}
        </div>
      )}
    </>
  )
}
