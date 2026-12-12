import browser from 'webextension-polyfill'
import type messages from '../public/_locales/en/messages.json'

export function t(key: keyof typeof messages, value?: string) {
  return browser.i18n.getMessage(key, value)
}
