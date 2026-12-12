import { useSignal, useSignalEffect } from '@preact/signals'
import { useEffect, useRef } from 'preact/hooks'
import browser from 'webextension-polyfill'
import {
  defaults,
  loadPreferences,
  type Preferences,
} from '../core/preferences'
import { language, t } from '../i18n'

export function usePreferences() {
  const preferences = useSignal(defaults)
  const status = useSignal<
    'loading' | 'ready' | 'saving' | 'saved' | 'saveError' | 'readError'
  >('loading')
  const queue = useRef(Promise.resolve())
  useEffect(() => {
    let mounted = true
    browser.storage.local
      .get(['fts_preferences', 'theme_preference'])
      .then((data) => {
        if (!mounted) return
        preferences.value = loadPreferences(data)
        status.value = 'ready'
      })
      .catch(() => {
        if (mounted) status.value = 'readError'
      })
    return () => {
      mounted = false
    }
  }, [])

  useSignalEffect(() => {
    const { theme, language: locale } = preferences.value
    language.value = locale
    const root = document.documentElement
    root.lang = t('language')
    root.dir = t('direction')
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => {
      root.classList.toggle(
        'dark',
        theme === 'dark' || (theme === 'system' && media.matches),
      )
      root.classList.toggle('light', theme === 'light')
    }
    sync()
    if (theme === 'system') {
      media.addEventListener('change', sync)
      return () => media.removeEventListener('change', sync)
    }
  })

  const change = (patch: Partial<Preferences>) => {
    const next = { ...preferences.peek(), ...patch }
    preferences.value = next
    status.value = 'saving'
    queue.current = queue.current.then(async () => {
      try {
        await browser.storage.local.set({
          fts_preferences: next,
          theme_preference: next.theme,
        })
        if (preferences.peek() === next) status.value = 'saved'
      } catch {
        if (preferences.peek() === next) status.value = 'saveError'
      }
    })
  }
  return { preferences, status, change }
}
