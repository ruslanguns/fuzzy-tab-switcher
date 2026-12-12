import { useComputed, useSignal } from '@preact/signals'

export function useNavigation(resultsSignal, onSelect, wrap = true) {
  const selectedId = useSignal(null)
  const selectedIndex = useComputed(() => {
    const id = selectedId.value
    if (id === null) return 0
    return Math.max(
      0,
      resultsSignal.value.findIndex((result) => result.tab.id === id),
    )
  })
  const selectIndex = (index) => {
    selectedId.value = resultsSignal.value[index]?.tab.id ?? null
  }
  const resetSelection = () => {
    selectedId.value = null
  }

  const handleKeyDown = (event) => {
    if (
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      (event.shiftKey && event.key !== 'Tab')
    )
      return
    const results = resultsSignal.value
    if (!results.length) return
    const index = selectedIndex.value
    const last = results.length - 1
    switch (event.key) {
      case 'ArrowDown':
        selectIndex(index === last ? (wrap ? 0 : last) : index + 1)
        break
      case 'ArrowUp':
        selectIndex(index === 0 ? (wrap ? last : 0) : index - 1)
        break
      case 'Tab':
        if (event.shiftKey ? index === 0 : index === last) return
        selectIndex(index + (event.shiftKey ? -1 : 1))
        break
      case 'Enter':
        if (!event.repeat) onSelect(results[index])
        break
      default:
        return
    }
    event.preventDefault()
  }

  return { selectedIndex, selectIndex, resetSelection, handleKeyDown }
}
