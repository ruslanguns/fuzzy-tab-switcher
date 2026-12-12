import type { Preferences } from './core/preferences'
import { language, t } from './i18n'

export function applyAppearance({
  theme,
  language: locale,
}: Pick<Preferences, 'theme' | 'language'>) {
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
}
