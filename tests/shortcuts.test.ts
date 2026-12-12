import { describe, expect, it } from 'vitest'
import {
  matchesShortcut,
  parseShortcut,
  readShortcuts,
} from '../src/core/shortcuts'

const event = {
  key: 'k',
  code: 'KeyK',
  altKey: true,
  shiftKey: false,
  metaKey: false,
  ctrlKey: false,
  isComposing: false,
}

describe('browser shortcut bindings', () => {
  it('distinguishes unassigned commands from missing browser data', () => {
    const bindings = readShortcuts(
      [{ name: '_execute_action', shortcut: '' }],
      false,
    )
    expect(bindings.toggle).toBeNull()
    expect(bindings.quickSwitch).toBeUndefined()
    expect(matchesShortcut(event, bindings.toggle)).toBe(false)
    expect(matchesShortcut(event, bindings.quickSwitch)).toBe(false)
  })

  it('uses the assigned shortcut and requires every modifier to match', () => {
    const { toggle } = readShortcuts(
      [{ name: '_execute_action', shortcut: 'Alt+Shift+K' }],
      false,
    )
    expect(matchesShortcut(event, toggle)).toBe(false)
    expect(matchesShortcut({ ...event, shiftKey: true }, toggle)).toBe(true)
    expect(
      matchesShortcut({ ...event, shiftKey: true, ctrlKey: true }, toggle),
    ).toBe(false)
    expect(
      matchesShortcut({ ...event, shiftKey: true, isComposing: true }, toggle),
    ).toBe(false)
  })

  it('understands macOS symbols, named keys and literal Control', () => {
    expect(parseShortcut('⇧⌘K', true)).toEqual(
      parseShortcut('Shift+Command+K', true),
    )
    expect(parseShortcut('Ctrl+K', true)?.labels).toEqual(['⌘', 'K'])
    expect(parseShortcut('MacCtrl+K', true)?.labels).toEqual(['⌃', 'K'])
    expect(
      matchesShortcut({ ...event, key: '˚' }, parseShortcut('⌥K', true)),
    ).toBe(true)
    expect(
      matchesShortcut({ ...event, key: 'ArrowUp' }, parseShortcut('⌥↑', true)),
    ).toBe(true)
    expect(
      matchesShortcut(
        { ...event, key: 'F12', altKey: false },
        parseShortcut('F12', false),
      ),
    ).toBe(true)
  })

  it('does not consume an unrelated or reserved key when the requested binding is unavailable', () => {
    expect(
      matchesShortcut(
        { ...event, ctrlKey: true, altKey: false, key: 'p', code: 'KeyP' },
        parseShortcut('', false),
      ),
    ).toBe(false)
    expect(
      matchesShortcut(
        { ...event, altKey: false },
        parseShortcut('Unknown+K', false),
      ),
    ).toBe(false)
    expect(
      matchesShortcut(
        { ...event, key: 'q', code: 'KeyQ' },
        parseShortcut('Alt+K', false),
      ),
    ).toBe(false)
  })
})
