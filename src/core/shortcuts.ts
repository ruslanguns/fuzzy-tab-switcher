import type { Commands } from 'webextension-polyfill'
import { CMD_QUICK_SWITCH } from '../constants'

const symbols: Record<string, string> = {
  Command: '⌘',
  Alt: '⌥',
  Shift: '⇧',
  Ctrl: '⌃',
}

const aliases: Record<string, string> = {
  '⌘': 'Command',
  '⌥': 'Alt',
  '⇧': 'Shift',
  '⌃': 'Ctrl',
  MacCtrl: 'Ctrl',
  Option: 'Alt',
  Cmd: 'Command',
  Control: 'Ctrl',
}

const keys: Record<string, string> = {
  Space: ' ',
  Comma: ',',
  Period: '.',
  Left: 'ArrowLeft',
  Right: 'ArrowRight',
  Up: 'ArrowUp',
  Down: 'ArrowDown',
  '←': 'ArrowLeft',
  '→': 'ArrowRight',
  '↑': 'ArrowUp',
  '↓': 'ArrowDown',
}

export function parseShortcut(shortcut: string, isMac: boolean) {
  const parts = shortcut
    .trim()
    .replace(/[⌘⌥⇧⌃]/gu, '$&+')
    .split('+')
    .map((part) => part.trim())
    .filter(Boolean)
  const key = parts.pop()
  if (!key) return null
  const modifiers = parts.map((part) =>
    isMac && part === 'Ctrl' ? 'Command' : (aliases[part] ?? part),
  )
  return {
    key: keys[key] ?? key,
    isMac,
    modifiers,
    labels: [
      ...modifiers.map((mod) => (isMac ? (symbols[mod] ?? mod) : mod)),
      key,
    ],
  }
}

export function shortcutLabel(shortcut: ReturnType<typeof parseShortcut>) {
  return shortcut?.labels
    .map((label) =>
      label === 'Period' ? '.' : label === 'Comma' ? ',' : label,
    )
    .join(shortcut.isMac ? '' : '+')
}

export function settingsShortcut(mac: boolean) {
  return parseShortcut('Ctrl+Comma', mac)
}

export function readShortcuts(commands: Commands.Command[], isMac: boolean) {
  const find = (name: string) => {
    const command = commands.find((item) => item.name === name)
    // An unreported command is different from an explicitly empty binding.
    return command ? parseShortcut(command.shortcut ?? '', isMac) : undefined
  }
  return {
    toggle: find('_execute_action'),
    quickSwitch: find(CMD_QUICK_SWITCH),
  }
}

type KeyEvent = Pick<
  KeyboardEvent,
  'key' | 'code' | 'altKey' | 'ctrlKey' | 'shiftKey' | 'metaKey' | 'isComposing'
>

export function matchesShortcut(
  event: KeyEvent,
  shortcut: ReturnType<typeof parseShortcut> | undefined,
) {
  if (!shortcut || event.isComposing) return false
  const { key, modifiers } = shortcut
  const pressed: Record<string, boolean> = {
    Command: event.metaKey,
    Alt: event.altKey,
    Shift: event.shiftKey,
    Ctrl: event.ctrlKey,
  }
  if (
    modifiers.some((name) => !Object.hasOwn(pressed, name)) ||
    Object.entries(pressed).some(
      ([name, down]) => modifiers.includes(name) !== down,
    )
  )
    return false
  if (event.key.toLowerCase() === key.toLowerCase()) return true
  if (
    event.shiftKey &&
    ((/^[0-9]$/.test(key) && event.code === `Digit${key}`) ||
      (key === '.' && event.code === 'Period'))
  )
    return true
  // Option can produce a symbol instead of a letter on macOS.
  return (
    shortcut.isMac &&
    event.altKey &&
    /^[a-z]$/i.test(key) &&
    event.code === `Key${key.toUpperCase()}`
  )
}

export type Bindings = ReturnType<typeof readShortcuts>
export type BindingName = keyof Bindings

export function sameShortcut(
  a: Bindings[BindingName],
  b: Bindings[BindingName],
) {
  return Boolean(
    a &&
      b &&
      a.key.toUpperCase() === b.key.toUpperCase() &&
      a.modifiers.length === b.modifiers.length &&
      a.modifiers.every((mod) => b.modifiers.includes(mod)),
  )
}
