# Privacy policy

Updated December 12, 2026

Fuzzy Tab Switcher searches open tabs on this device. The extension has no analytics, advertising, developer-operated data collection or cloud sync.

## Required access

- **Tabs** provides titles, URLs, favicons, window IDs and state for search and tab actions. The popup keeps its index in memory. Private and regular windows have separate results.
- **Storage** keeps preferences, shortcuts within the popup, aliases and excluded domains in the local browser profile. Settings can restore their defaults.
- The extension records numeric tab and window IDs, activation timestamps and counts locally for quick switching and ranking. Quick switching keeps the most recently selected tab IDs in order for each window and skips closed or moved tabs. In private windows this list stays in memory and resets when the background process stops. Recent sorting there depends on timestamps provided by the browser. The extension skips persistent activity and frequency tracking for private tabs. Closing a tab clears its activity record. The extension filters out activity older than seven days and prunes it on subsequent activations. It does not store titles or URLs in this activity log.

## Choices that use additional data

- **Workspaces** save a name and a list of HTTP and HTTPS addresses locally only when you choose Save. Review the preview first. Paths, query strings and fragments can contain sensitive data. Private tabs, excluded sites and addresses with embedded credentials are omitted. Each workspace remains until you delete it in Workspaces or clear extension data. Restoring it opens missing pages in your browser.
- **Bookmarks, history and sessions** are optional permissions in Chrome and Firefox. Each source requests access separately in Sources. History searches cover the last seven days. The browser supplies recently closed tabs and restores the one you choose. Results are transient. Revoke each permission from Sources or your browser's extension settings. Resetting preferences leaves permissions and workspaces intact.
- **Web search** is disabled by default. After selecting DuckDuckGo, Google or Bing, submitting a query opens that provider's search URL. The provider receives the query under its own privacy policy. The extension does not send keystrokes or request suggestions.
- **Copy address** writes the selected URLs to the system clipboard. Clipboard managers and other applications may be able to read them.

Workspaces and optional search sources, including web search, are disabled in private windows. Opening, restoring or duplicating a page may cause the browser to contact that site.

For questions, contact the developer through the [GitHub repository](https://github.com/ruslanguns/fuzzy-tab-switcher).
