import { signal } from '@preact/signals'
import browser from 'webextension-polyfill'
import en from '../public/_locales/en/messages.json'
import es from '../public/_locales/es/messages.json'
import type { Preferences } from './core/preferences'

export const language = signal<Preferences['language']>('auto')

export function t(key: keyof typeof en, value?: string) {
  const locale = language.value
  if (locale === 'auto') return browser.i18n.getMessage(key, value)
  const text = (locale === 'es' ? es : en)[key].message
  return text.replace(/\$\w+\$/g, () => value ?? '')
}
