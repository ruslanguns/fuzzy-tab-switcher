import { useSignal, useSignalEffect } from '@preact/signals'
import { useEffect, useRef } from 'preact/hooks'
import browser from 'webextension-polyfill'
import { applyAppearance } from '../appearance'
import {
  defaults,
  loadPreferences,
  type Preferences,
} from '../core/preferences'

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

  useSignalEffect(() => applyAppearance(preferences.value))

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
