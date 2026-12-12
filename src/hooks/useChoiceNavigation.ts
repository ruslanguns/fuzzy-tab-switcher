import { useSignal } from '@preact/signals'
import { useLayoutEffect, useRef } from 'preact/hooks'

// DOM focus stays in the combobox. Only the active option scrolls.
export function useChoiceNavigation(length: number, wrap = true) {
  const position = useSignal(0)
  const index = Math.max(0, Math.min(position.value, length - 1))
  const current = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    current.current?.scrollIntoView({ block: 'nearest' })
  }, [index, length])
  const select = (next: number) => {
    position.value = next
  }
  const navigate = (event: KeyboardEvent) => {
    if (
      !length ||
      event.defaultPrevented ||
      event.isComposing ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey
    )
      return false
    const step =
      event.key === 'ArrowDown'
        ? 1
        : event.key === 'ArrowUp'
          ? -1
          : event.key === 'PageDown'
            ? 6
            : event.key === 'PageUp'
              ? -6
              : 0
    if (!step) return false
    event.preventDefault()
    select(
      wrap && Math.abs(step) === 1
        ? (index + step + length) % length
        : Math.max(0, Math.min(length - 1, index + step)),
    )
    return true
  }
  return { index, current, select, navigate }
}
