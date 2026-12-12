export interface Preferences {
  theme: 'system' | 'light' | 'dark'
  language: 'auto' | 'en' | 'es'
  scope: 'all' | 'current'
  order: 'recent' | 'browser'
  compact: boolean
  showUrls: boolean
  showIcons: boolean
  showIndicators: boolean
  showShortcuts: boolean
  tabNavigation: boolean
  excluded: string[]
  aliases: { name: string; domain: string }[]
}

export const defaults: Preferences = {
  theme: 'system',
  language: 'auto',
  scope: 'all',
  order: 'recent',
  compact: false,
  showUrls: true,
  showIcons: true,
  showIndicators: true,
  showShortcuts: true,
  tabNavigation: true,
  excluded: [],
  aliases: [],
}

export function domainName(input: string) {
  const value = input.trim()
  if (!value || /[\s/@:?#\\]/.test(value)) return ''
  try {
    const domain = new URL(`https://${value}`).hostname.replace(/\.$/, '')
    return domain
      .split('.')
      .every((label) => /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(label))
      ? domain
      : ''
  } catch {
    return ''
  }
}

export function loadPreferences(data: Record<string, unknown>): Preferences {
  const stored = data.fts_preferences
  const prefs =
    stored && typeof stored === 'object' ? (stored as Partial<Preferences>) : {}
  const theme = prefs.theme ?? data.theme_preference
  const settings = { ...defaults }
  for (const key of [
    'compact',
    'showUrls',
    'showIcons',
    'showIndicators',
    'showShortcuts',
    'tabNavigation',
  ] as const) {
    const value = prefs[key]
    if (typeof value === 'boolean') settings[key] = value
  }
  if (theme === 'light' || theme === 'dark') settings.theme = theme
  if (prefs.language === 'en' || prefs.language === 'es')
    settings.language = prefs.language
  if (prefs.scope === 'current') settings.scope = 'current'
  if (prefs.order === 'browser') settings.order = 'browser'
  if (Array.isArray(prefs.excluded))
    settings.excluded = prefs.excluded.filter(
      (domain) =>
        typeof domain === 'string' && domain && domainName(domain) === domain,
    )
  if (Array.isArray(prefs.aliases))
    settings.aliases = prefs.aliases.filter(
      (alias) =>
        typeof alias?.name === 'string' &&
        alias.name.trim() &&
        typeof alias.domain === 'string' &&
        alias.domain &&
        domainName(alias.domain) === alias.domain,
    )
  return settings
}
