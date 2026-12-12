import { signal } from '@preact/signals'
import en from '../public/_locales/en/messages.json'
import es from '../public/_locales/es/messages.json'
import type { Preferences } from './core/preferences'

export const language = signal<Preferences['language']>('auto')

type Translator = (key: keyof typeof en, value?: string) => string
let systemMessage: Translator | undefined

export function setSystemTranslator(translate: Translator) {
  systemMessage = translate
}

export function t(key: keyof typeof en, value?: string) {
  const locale = language.value
  if (locale === 'auto' && systemMessage) return systemMessage(key, value)
  const text = (locale === 'es' ? es : en)[key].message
  return text.replace(/\$\w+\$/g, () => value ?? '')
}
