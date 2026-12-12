import { bindings, type Filter, filters, loadBindings } from './actions'
export interface Preferences {
  ranking: 'relevance' | 'recent' | 'frequent'
  typos: boolean
  ignoreTracking: boolean
  wrapNavigation: boolean
  recentScope: 'all' | 'current'
  initialFilters: Filter[]
  bindings: typeof bindings
  engine: 'off' | 'duckduckgo' | 'google' | 'bing'
  theme: 'system' | 'light' | 'dark'
  language: 'auto' | 'en' | 'es'
  scope: 'all' | 'current'
  order: 'recent' | 'browser'
  compact: boolean
  showUrls: boolean
  showIcons: boolean
  showIndicators: boolean
  showShortcuts: boolean
  tabMode: 'actions' | 'tabResults' | 'tabControls'
  excluded: string[]
  aliases: { name: string; domain: string }[]
}

export const defaults: Preferences = {
  ranking: 'relevance',
  typos: true,
  ignoreTracking: false,
  wrapNavigation: true,
  recentScope: 'all',
  initialFilters: [],
  bindings,
  engine: 'off',
  theme: 'system',
  language: 'auto',
  scope: 'all',
  order: 'recent',
  compact: false,
  showUrls: true,
  showIcons: true,
  showIndicators: true,
  showShortcuts: true,
  tabMode: 'actions',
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
    'typos',
    'ignoreTracking',
    'wrapNavigation',
    'compact',
    'showUrls',
    'showIcons',
    'showIndicators',
    'showShortcuts',
  ] as const) {
    const value = prefs[key]
    if (typeof value === 'boolean') settings[key] = value
  }
  settings.bindings = loadBindings(prefs.bindings)
  if (prefs.tabMode === 'tabResults' || prefs.tabMode === 'tabControls')
    settings.tabMode = prefs.tabMode
  else if (!prefs.tabMode) {
    // Older versions saved the entire set of shortcuts even for a theme change.
    if ('tabNavigation' in prefs && prefs.tabNavigation === true)
      settings.tabMode = 'tabResults'
    else if (settings.bindings.actions === 'Ctrl+Period')
      settings.bindings.actions = ''
    else if (settings.bindings.actions) settings.tabMode = 'tabControls'
  }
  if (prefs.recentScope === 'current') settings.recentScope = 'current'
  if (prefs.ranking === 'recent' || prefs.ranking === 'frequent')
    settings.ranking = prefs.ranking
  if (
    prefs.engine === 'duckduckgo' ||
    prefs.engine === 'google' ||
    prefs.engine === 'bing'
  )
    settings.engine = prefs.engine
  if (Array.isArray(prefs.initialFilters))
    settings.initialFilters = filters.filter((key) =>
      prefs.initialFilters?.includes(key),
    )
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
