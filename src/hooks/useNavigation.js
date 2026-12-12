import { useSignal, useSignalEffect } from '@preact/signals'

export function useNavigation(resultsSignal, onSelect) {
  const selectedIndex = useSignal(0)

  useSignalEffect(() => {
    if (selectedIndex.value >= resultsSignal.value.length)
      selectedIndex.value = 0
  })

  const handleKeyDown = (event) => {
    const results = resultsSignal.value
    if (!results.length) return
    const index = selectedIndex.value
    const last = results.length - 1
    switch (event.key) {
      case 'ArrowDown':
        selectedIndex.value = index === last ? 0 : index + 1
        break
      case 'ArrowUp':
        selectedIndex.value = index === 0 ? last : index - 1
        break
      case 'Tab':
        if (event.shiftKey ? index === 0 : index === last) return
        selectedIndex.value += event.shiftKey ? -1 : 1
        break
      case 'Enter':
        onSelect(results[index])
        break
      default:
        return
    }
    event.preventDefault()
  }

  return { selectedIndex, handleKeyDown }
}
