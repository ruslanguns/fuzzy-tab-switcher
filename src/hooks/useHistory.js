import { useSignal } from '@preact/signals'
import { useEffect } from 'preact/hooks'
import browser from 'webextension-polyfill'
import { STORAGE_KEY_HISTORY } from '../constants'
import { recentAccess } from '../core/history'

export function useHistory() {
  const history = useSignal({ times: {}, frequency: {} })
  useEffect(() => {
    let mounted = true
    browser.storage.local
      .get([STORAGE_KEY_HISTORY, 'fts_frequency'])
      .then((data) => {
        if (mounted)
          history.value = {
            times: recentAccess(data[STORAGE_KEY_HISTORY]),
            frequency: data.fts_frequency ?? {},
          }
      })
      .catch(() => {
        /* The browser's tab order is the fallback. */
      })
    return () => {
      mounted = false
    }
  }, [])
  return history
}
